import type { LogoutPayload } from "@/lib/services/dto";
import * as authService from "@/lib/services/auth";
import { invalidParams } from "@/lib/services/errors";
import { handle, getRequestBody } from "../../http";

export function POST(req: Request) {
  return handle(req, async () => {
    const { allDevices = false } = req.body ? await getRequestBody<LogoutPayload>(req) : {};
    if(typeof allDevices !== "boolean") {
      throw invalidParams("Expected a boolean for allDevices.");
    }

    const cookie = await authService.logout(req, allDevices);

    return new Response(null, {
      status: 204,
      headers: { "Set-Cookie": cookie }
    });
  });
}
