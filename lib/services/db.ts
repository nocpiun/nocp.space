import { env } from "cloudflare:workers";

export function db() {
  return env.DB;
}
