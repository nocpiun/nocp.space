import { env } from "cloudflare:workers";
import { BindingError } from "./errors";

export async function query<T>(operation: string, run: (db: D1Database) => Promise<T>): Promise<T> {
  try {
    return await run(env.DB);
  } catch(error) {
    throw new BindingError("d1", operation, error);
  }
}
