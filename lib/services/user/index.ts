import type { User } from "../dto";
import { forbidden, userNotFound } from "../errors";
import { saveProfile, updateBanStatus } from "./db";
import type { UserProfile, UserRecord } from "./types";
import { isAdmin } from "./utils";

export { getUserById, incrementSessionVersion } from "./db";
export { isAdmin, toPublicUser } from "./utils";
export type { User } from "../dto";
export type { UserProfile, UserRecord } from "./types";

export async function upsertUser(profile: UserProfile): Promise<UserRecord> {
  const user = await saveProfile(profile);
  if(!user) throw new Error("Failed to save user.");

  return user;
}

export async function setBanned(actor: User, id: number, banned: boolean): Promise<void> {
  if(!actor.isAdmin || isAdmin(id)) throw forbidden();

  const updated = await updateBanStatus(id, banned);
  if(!updated) throw userNotFound();
}
