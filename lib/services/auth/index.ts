import type { User } from "../dto";
import type { UserRecord } from "../user";
import type { SessionAccess } from "./types";
import { randomBytes } from "node:crypto";
import { banned, forbidden, invalidParams, unauthorized } from "../errors";
import * as userService from "../user";
import {
  cookie,
  readCookie,
  loginCookie,
  sessionCookie,
  getAuthorizationUrl,
  getProfile,
  encryptLogin,
  verifyLogin,
  loginTTL,
  signSession,
  verifySession,
  sessionTTL
} from "./utils";

export { cookie, loginCookie } from "./utils";

// GitHub sign-in
export async function authorize(url: URL) {
  const target = URL.parse(url.searchParams.get("return_to") ?? "/", url.origin);

  if(
    !target
    || target.protocol !== url.protocol
    || target.origin !== url.origin
    || target.username
    || target.password
    || target.pathname.startsWith("/api/")
    || target.href.length > 1500
  ) {
    throw invalidParams("Invalid return URL.");
  }

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");

  // Send GitHub the PKCE challenge. Keep the verifier and return URL in a short-lived encrypted cookie.
  const location = getAuthorizationUrl(url.origin, state, verifier);
  const token = await encryptLogin(url.origin, state, verifier, target.href);

  return { location, cookie: cookie(loginCookie, token, loginTTL) };
}

export async function callback(req: Request) {
  const { origin, searchParams } = new URL(req.url);

  const token = await readCookie(loginCookie, req);
  const login = await verifyLogin(token ?? "", origin, searchParams.get("state"));

  if(searchParams.has("error")) {
    return { location: login.returnTo, cookie: null };
  }

  const code = searchParams.get("code");
  if(!code) throw invalidParams("Missing authorization code.");

  const profile = await getProfile(origin, code, login.verifier);
  const user = await userService.upsertUser(profile);

  return { location: login.returnTo, cookie: await createSession(user) };
}

// Session management
async function createSession(user: UserRecord): Promise<string> {
  if(user.banned) throw banned();

  const token = await signSession(user.id, user.sessionVersion);

  return cookie(sessionCookie, token, sessionTTL);
}

async function resolveUser(req: Request | undefined, access: SessionAccess): Promise<User | null> {
  const token = await readCookie(sessionCookie, req);
  if(!token) return null;

  const session = await verifySession(token);
  if(!session) return null;

  const user = await userService.getUserById(session.id);
  if(!user) return null;

  // Banned users can browse anonymously. Protected endpoints return 403.
  if(user.banned) {
    if(access === "protected") throw banned();
    return null;
  }

  if(user.sessionVersion !== session.version) return null;

  return userService.toPublicUser(user);
}

export function getCurrentUser(req?: Request): Promise<User | null> {
  return resolveUser(req, "public");
}

export async function requireUser(req?: Request): Promise<User> {
  const user = await resolveUser(req, "protected");
  if(!user) throw unauthorized();

  return user;
}

export async function requireAdmin(req?: Request): Promise<User> {
  const user = await requireUser(req);
  if(!user.isAdmin) throw forbidden();

  return user;
}

export async function logout(req: Request, allDevices: boolean): Promise<string> {
  if(allDevices) {
    const user = await requireUser(req);
    await userService.incrementSessionVersion(user.id);
  }

  return cookie(sessionCookie);
}
