import type { ApiError } from "@/lib/services/dto";
import {
  forbidden, invalidParams, payloadTooLarge, ServiceError, unsupportedMediaType
} from "@/lib/services/errors";
import { checkIpLimit } from "@/lib/services/rate-limit";

export interface IdContext {
  params: Promise<{ id: string }>;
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
      const body: ApiError = { code: error.code, message: error.message };
      res = Response.json(body, { status: error.status });

      if(error.retryAfter) {
        res.headers.set("Retry-After", String(error.retryAfter));
      }
    } else {
      console.error("Comment API request failed", {
        method: req.method,
        path: new URL(req.url).pathname
      });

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
