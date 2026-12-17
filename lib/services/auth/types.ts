export type SessionAccess = "public" | "protected";
export type KeyPurpose = "comments-session" | "comments-login";

export interface Session {
  id: number;
  version: number;
}

export interface LoginState {
  verifier: string;
  returnTo: string;
}

export interface GitHubRequest {
  headers: Record<string, string>;
  body?: string;
}

export interface GitHubToken {
  access_token?: string;
}

export interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
}
