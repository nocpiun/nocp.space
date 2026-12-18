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

function getClientIp(headers: Headers) {
  return headers.get("CF-Connecting-IP") ?? "unknown";
}

// Server-rendered comments and API reads share the same per-IP quota.
export function checkReadLimit(headers: Headers) {
  return enforceLimit("READ_LIMIT", `read:ip:${getClientIp(headers)}`);
}

export function checkIpLimit(req: Request, action: IpAction) {
  if(action === "read") return checkReadLimit(req.headers);

  const ip = getClientIp(req.headers);

  // Count OAuth redirects and callbacks separately.
  if(action === "login") {
    const path = new URL(req.url).pathname;
    return enforceLimit("ACTION_LIMIT", `${path}:ip:${ip}`);
  }

  return enforceLimit("WRITE_LIMIT", `write:ip:${ip}`);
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
