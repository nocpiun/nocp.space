import * as authService from "@/lib/services/auth";
import { handle } from "../../http";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return handle(req, async () => {
    const result = await authService.authorize(new URL(req.url));

    return new Response(null, {
      status: 302,
      headers: {
        Location: result.location,
        "Set-Cookie": result.cookie
      }
    });
  }, true);
}
