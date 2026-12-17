import { env } from "cloudflare:workers";
import { rateLimited } from "./errors";

type IpAction = "read" | "write" | "login";
type UserAction = "create" | "edit" | "delete" | "like" | "moderate";

async function enforceLimit(binding: RateLimit, key: string, retryAfter = 60) {
  const { success } = await binding.limit({ key });
  if(!success) throw rateLimited(retryAfter);
}

// Limit requests by IP before reading the session. Count OAuth redirects and callbacks separately.
export function checkIpLimit(req: Request, action: IpAction) {
  const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";

  const limits = {
    read: env.READ_LIMIT,
    write: env.WRITE_LIMIT,
    login: env.ACTION_LIMIT
  };

  const scope = action === "login" ? new URL(req.url).pathname : action;

  return enforceLimit(limits[action], `${scope}:ip:${ip}`);
}

export async function checkUserLimit(userId: number, action: UserAction) {
  const key = `${action}:user:${userId}`;

  // Comments and replies share the same burst and per-minute limits across all threads.
  if(action === "create") {
    await enforceLimit(env.COMMENT_BURST, key, 10);
    await enforceLimit(env.COMMENT_LIMIT, key);
    return;
  }

  const binding = action === "like" ? env.WRITE_LIMIT : env.ACTION_LIMIT;

  await enforceLimit(binding, key);
}
