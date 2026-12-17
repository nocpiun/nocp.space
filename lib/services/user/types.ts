import type { User } from "../dto";

export type UserProfile = Omit<User, "isAdmin">;

export interface UserRecord extends UserProfile {
  banned: number;
  sessionVersion: number;
}
