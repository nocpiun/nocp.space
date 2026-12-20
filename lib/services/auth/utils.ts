import type { UserProfile } from "../user";
import type {
  GitHubRequest,
  GitHubToken,
  GitHubUser,
  KeyPurpose,
  LoginState,
  Session
} from "./types";
import { createHash, createHmac } from "node:crypto";
import { env } from "cloudflare:workers";
import { EncryptJWT, jwtDecrypt, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import {
  authUnavailable,
  githubUnavailable,
  invalidProfile,
  invalidState,
  unauthorized
} from "../errors";

export const sessionTTL = 7 * 24 * 60 * 60;
export const loginTTL = 600;

export const sessionCookie = "__Host-comment-session";
export const loginCookie = "__Host-comment-login";

export async function readCookie(name: string, req?: Request) {
  // Route handlers pass a Request. Server components read cookies from the current render.
  if(!req) {
    const store = await cookies();

    return store.get(name)?.value;
  }

  const prefix = name + "=";
  const entry = req.headers
    .get("Cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  return entry?.slice(prefix.length);
}

export function cookie(name: string, value = "", maxAge = 0) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

// OAuth redirects and GitHub API requests
function getCallbackUrl(origin: string): string {
  if(!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    throw authUnavailable("GitHub login is not configured.");
  }

  return origin + "/api/auth/github/callback";
}

export function getAuthorizationUrl(origin: string, state: string, verifier: string): string {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    redirect_uri: getCallbackUrl(origin),
    client_id: env.GITHUB_CLIENT_ID,
    state,
    code_challenge: createHash("sha256")
      .update(verifier)
      .digest("base64url"),
    code_challenge_method: "S256"
  }).toString();

  return url.href;
}

async function requestGitHub<T>(url: string, options: GitHubRequest): Promise<T> {
  try {
    const res = await fetch(url, {
      method: options.body ? "POST" : "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "nocp-space-comments",
        ...options.headers
      },
      body: options.body,
      redirect: "manual",
      signal: AbortSignal.timeout(10_000)
    });

    if(res.ok) return await res.json() as T;
  } catch {
    // GitHub responses may contain credentials. Only expose the generic error below.
  }

  throw githubUnavailable();
}

async function exchangeCode(origin: string, code: string, verifier: string): Promise<string> {
  const token = await requestGitHub<GitHubToken>("https://github.com/login/oauth/access_token", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      redirect_uri: getCallbackUrl(origin),
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: verifier
    })
  });

  if(!token.access_token) throw unauthorized("GitHub authorization failed.");

  return token.access_token;
}

export async function getProfile(origin: string, code: string, verifier: string): Promise<UserProfile> {
  const accessToken = await exchangeCode(origin, code, verifier);
  const user = await requestGitHub<GitHubUser>("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if(
    !Number.isSafeInteger(user.id)
    || user.id < 1
    || !user.login
    || !user.avatar_url
  ) {
    throw invalidProfile();
  }

  return {
    id: user.id,
    username: user.login,
    nickname: user.name ?? null,
    avatarUrl: user.avatar_url
  };
}

// Derive separate keys for OAuth state encryption and session signing.
function deriveKey(purpose: KeyPurpose) {
  if(!/^[0-9a-f]{64}$/i.test(env.COMMENT_SESSION_SECRET ?? "")) {
    throw authUnavailable("Session signing is not configured.");
  }

  const secret = Buffer.from(env.COMMENT_SESSION_SECRET, "hex");

  return createHmac("sha256", secret)
    .update(purpose)
    .digest();
}

export function signSession(id: number, version: number) {
  return new SignJWT({ ver: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setAudience("comments")
    .setIssuedAt()
    .setExpirationTime(`${sessionTTL}s`)
    .sign(deriveKey("comments-session"));
}

export async function verifySession(token: string): Promise<Session | null> {
  const secret = deriveKey("comments-session");

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      audience: "comments",
      requiredClaims: ["exp", "sub", "ver"]
    });

    const id = Number(payload.sub);
    if(!Number.isSafeInteger(id) || id <= 0) return null;
    if(typeof payload.ver !== "number" || !Number.isSafeInteger(payload.ver)) {
      return null;
    }

    return { id, version: payload.ver };
  } catch {
    // Treat invalid and expired tokens as anonymous sessions.
    return null;
  }
}

export function encryptLogin(origin: string, state: string, verifier: string, returnTo: string) {
  return new EncryptJWT({ state, verifier, returnTo })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setAudience(origin)
    .setExpirationTime(`${loginTTL}s`)
    .encrypt(deriveKey("comments-login"));
}

export async function verifyLogin(token: string, origin: string, state: string | null): Promise<LoginState> {
  const secret = deriveKey("comments-login");

  try {
    const { payload } = await jwtDecrypt(token, secret, {
      audience: origin,
      keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"],
      requiredClaims: ["exp"]
    });

    if(
      state
      && state === payload.state
      && typeof payload.verifier === "string"
      && typeof payload.returnTo === "string"
    ) {
      return { verifier: payload.verifier, returnTo: payload.returnTo };
    }
  } catch {
    // Return the same error for decryption failures and state mismatches.
  }

  throw invalidState();
}
