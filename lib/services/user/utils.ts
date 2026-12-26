import type { User } from "../dto";
import type { UserProfile } from "./types";
import { env } from "cloudflare:workers";

export function isAdmin(id: number) {
  return String(id) === env.COMMENT_ADMIN_ID;
}

// Only expose public fields. Keep the session version and ban status private.
export function toPublicUser({ id, username, nickname, avatarUrl }: UserProfile): User {
  return {
    id,
    username,
    nickname,
    avatarUrl,
    isAdmin: isAdmin(id)
  };
}
