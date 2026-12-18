import * as authService from "@/lib/services/auth";
import * as commentService from "@/lib/services/comment";
import { invalidParams } from "@/lib/services/errors";
import { checkUserLimit } from "@/lib/services/rate-limit";
import { handle, type IdContext } from "../../../http";

function like(req: Request, { params }: IdContext) {
  return handle(req, async () => {
    const user = await authService.requireUser(req);
    await checkUserLimit(user.id, "like");

    const rawId = (await params).id;
    const id = Number(rawId);

    if(
      !Number.isSafeInteger(id)
      || id < 1
      || String(id) !== rawId
    ) {
      throw invalidParams("Invalid ID.");
    }

    const result = await commentService.setLiked(user, id, req.method === "PUT");

    return Response.json(result);
  });
}

export const PUT = like;
export const DELETE = like;
