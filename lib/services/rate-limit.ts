import { env } from "cloudflare:workers";
import { BindingError, rateLimited } from "./errors";

type IpAction = "read" | "write" | "login";
type UserAction = "create" | "edit" | "delete" | "like" | "moderate";
type LimitBinding = "READ_LIMIT" | "WRITE_LIMIT" | "ACTION_LIMIT" | "COMMENT_BURST" | "COMMENT_LIMIT";

async function enforceLimit(binding: LimitBinding, key: string, retryAfter = 60) {
  try {
    const { success } = await env[binding].limit({ key });
    if(success) return;
  } catch(error) {
    throw new BindingError("rate_limit", binding, error);
  }

  throw rateLimited(retryAfter);
}

// Limit requests by IP before reading the session. Count OAuth redirects and callbacks separately.
export function checkIpLimit(req: Request, action: IpAction) {
  const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";

  const limits: Record<IpAction, LimitBinding> = {
    read: "READ_LIMIT",
    write: "WRITE_LIMIT",
    login: "ACTION_LIMIT"
  };

  const scope = action === "login" ? new URL(req.url).pathname : action;

  return enforceLimit(limits[action], `${scope}:ip:${ip}`);
}

export async function checkUserLimit(userId: number, action: UserAction) {
  const key = `${action}:user:${userId}`;

  // Comments and replies share the same burst and per-minute limits across all threads.
  if(action === "create") {
    await enforceLimit("COMMENT_BURST", key, 10);
    await enforceLimit("COMMENT_LIMIT", key);
    return;
  }

  const binding = action === "like" ? "WRITE_LIMIT" : "ACTION_LIMIT";

  await enforceLimit(binding, key);
}
