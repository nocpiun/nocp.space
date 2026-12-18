import * as authService from "@/lib/services/auth";
import * as userService from "@/lib/services/user";
import { invalidParams } from "@/lib/services/errors";
import { checkUserLimit } from "@/lib/services/rate-limit";
import { handle, type IdContext } from "../../../../http";

function ban(req: Request, { params }: IdContext) {
  return handle(req, async () => {
    const admin = await authService.requireAdmin(req);
    await checkUserLimit(admin.id, "moderate");

    const rawId = (await params).id;
    const id = Number(rawId);

    if(
      !Number.isSafeInteger(id)
      || id < 1
      || String(id) !== rawId
    ) {
      throw invalidParams("Invalid ID.");
    }

    await userService.setBanned(admin, id, req.method === "PUT");

    return new Response(null, { status: 204 });
  });
}

export const PUT = ban;
export const DELETE = ban;
