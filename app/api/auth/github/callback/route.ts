import * as authService from "@/lib/services/auth";
import { handle } from "../../../http";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return handle(req, async () => {
    const result = await authService.callback(req);

    const headers = new Headers({ Location: result.location });
    headers.append("Set-Cookie", authService.cookie(authService.loginCookie));
    if(result.cookie) headers.append("Set-Cookie", result.cookie);

    return new Response(null, { status: 302, headers });
  }, true);
}
