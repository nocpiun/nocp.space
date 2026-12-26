import type { ApiError } from "@/lib/services/dto";
import {
  BindingError,
  forbidden,
  invalidParams,
  payloadTooLarge,
  ServiceError,
  unsupportedMediaType
} from "@/lib/services/errors";
import { checkIpLimit } from "@/lib/services/rate-limit";

export interface IdContext {
  params: Promise<{ id: string }>
}

// Never log raw messages, stack traces or arbitrary error properties from a binding.
function getErrorType(error: unknown) {
  if(error instanceof TypeError) return "TypeError";
  if(error instanceof RangeError) return "RangeError";
  if(error instanceof SyntaxError) return "SyntaxError";
  if(error instanceof ReferenceError) return "ReferenceError";
  if(error instanceof Error) return "Error";

  return "Unknown";
}

function logFailure(req: Request, error: unknown) {
  const binding = error instanceof BindingError ? error : null;
  const service = error instanceof ServiceError ? error : null;
  const path = new URL(req.url).pathname.replace(/^(\/api\/comments\/(?:users\/)?)[^/]+/, "$1:id");

  console.error("Comment API request failed", {
    method: req.method,
    path,
    status: service?.status ?? 500,
    stage: binding?.stage ?? (service ? "service" : "handler"),
    operation: binding?.operation,
    errorType: service?.code ?? getErrorType(binding ? binding.cause : error)
  });
}

export async function handle(req: Request, run: () => Promise<Response>, login = false) {
  let res: Response;

  try {
    const write = req.method !== "GET";
    if(write && req.headers.get("Origin") !== new URL(req.url).origin) {
      throw forbidden();
    }

    await checkIpLimit(req, login ? "login" : write ? "write" : "read");
    res = await run();
  } catch(error) {
    if(error instanceof ServiceError) {
      if(error.status >= 500) logFailure(req, error);

      const body: ApiError = { code: error.code, message: error.message };
      res = Response.json(body, { status: error.status });

      if(error.retryAfter) {
        res.headers.set("Retry-After", String(error.retryAfter));
      }
    } else {
      logFailure(req, error);

      const body: ApiError = { code: "INTERNAL_ERROR", message: "Internal server error." };
      res = Response.json(body, { status: 500 });
    }
  }

  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "no-referrer");

  return res;
}

// The payload type provides field names. Callers still check the values at runtime.
export async function getRequestBody<T extends object>(
  req: Request
): Promise<Partial<Record<keyof T, unknown>>> {
  const contentType = req.headers
    .get("Content-Type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();

  if(contentType !== "application/json") {
    throw unsupportedMediaType();
  }

  const reader = req.body?.getReader();
  if(!reader) throw invalidParams("Missing request body.");

  const chunks: Uint8Array[] = [];
  let size = 0;

  try {
    while(true) {
      const { done, value } = await reader.read();
      if(done) break;

      size += value.byteLength;
      if(size > 16 * 1024) {
        await reader.cancel();
        throw payloadTooLarge();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    const text = Buffer.concat(chunks).toString("utf8");
    const payload = JSON.parse(text);

    if(
      payload
      && typeof payload === "object"
      && !Array.isArray(payload)
    ) {
      return payload;
    }
  } catch {
    // Use the same error for malformed JSON and non-object bodies.
  }

  throw invalidParams("Expected a JSON object.");
}
