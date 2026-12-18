export class ServiceError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly retryAfter?: number
  ) {
    super(message);
  }
}

// Internal diagnostics only. Binding failures must never become API response messages.
export class BindingError extends Error {
  constructor(
    readonly stage: "d1" | "rate_limit",
    readonly operation: string,
    cause: unknown
  ) {
    super("Worker binding failed.", { cause });
  }
}

// Request handling
export function invalidParams(message = "Invalid parameters."): ServiceError {
  return new ServiceError(400, "INVALID_PARAMS", message);
}

export function unsupportedMediaType(): ServiceError {
  return new ServiceError(415, "UNSUPPORTED_MEDIA_TYPE", "Expected application/json.");
}

export function payloadTooLarge(): ServiceError {
  return new ServiceError(413, "PAYLOAD_TOO_LARGE", "Request too large.");
}

export function rateLimited(retryAfter: number): ServiceError {
  return new ServiceError(429, "RATE_LIMITED", "Too many requests. Try again later.", retryAfter);
}

// Authentication and access
export function unauthorized(message = "Please sign in."): ServiceError {
  return new ServiceError(401, "UNAUTHORIZED", message);
}

export function forbidden(): ServiceError {
  return new ServiceError(403, "FORBIDDEN", "Permission denied.");
}

export function authUnavailable(message: string): ServiceError {
  return new ServiceError(503, "AUTH_UNAVAILABLE", message);
}

export function githubUnavailable(): ServiceError {
  return new ServiceError(502, "GITHUB_UNAVAILABLE", "GitHub is unavailable.");
}

export function invalidProfile(): ServiceError {
  return new ServiceError(502, "INVALID_PROFILE", "Invalid GitHub profile.");
}

export function invalidState(): ServiceError {
  return new ServiceError(401, "INVALID_STATE", "Invalid or expired login. Please sign in again.");
}

// Users
export function banned(): ServiceError {
  return new ServiceError(403, "USER_BANNED", "This account is banned.");
}

export function userNotFound(): ServiceError {
  return new ServiceError(404, "USER_NOT_FOUND", "User not found.");
}

// Comments
export function threadNotFound(): ServiceError {
  return new ServiceError(404, "THREAD_NOT_FOUND", "Unknown comment thread.");
}

export function commentNotFound(): ServiceError {
  return new ServiceError(404, "COMMENT_NOT_FOUND", "Comment not found.");
}

export function invalidContent(maxLength: number): ServiceError {
  return new ServiceError(400, "INVALID_CONTENT", `Expected 1 to ${maxLength} characters.`);
}

export function invalidReply(): ServiceError {
  return new ServiceError(400, "INVALID_REPLY", "Invalid reply target.");
}

export function duplicateComment(): ServiceError {
  return new ServiceError(409, "DUPLICATE_COMMENT", "This comment was already posted.");
}
