import type { UpdateCommentPayload } from "@/lib/services/dto";
import * as authService from "@/lib/services/auth";
import * as commentService from "@/lib/services/comment";
import { invalidParams } from "@/lib/services/errors";
import { checkUserLimit } from "@/lib/services/rate-limit";
import { handle, getRequestBody, type IdContext } from "../../http";

export function PATCH(req: Request, { params }: IdContext) {
  return handle(req, async () => {
    const user = await authService.requireUser(req);
    await checkUserLimit(user.id, "edit");

    const rawId = (await params).id;
    const id = Number(rawId);

    if(
      !Number.isSafeInteger(id)
      || id < 1
      || String(id) !== rawId
    ) {
      throw invalidParams("Invalid ID.");
    }

    const { content } = await getRequestBody<UpdateCommentPayload>(req);

    await commentService.updateComment(user, id, content);

    return new Response(null, { status: 204 });
  });
}

export function DELETE(req: Request, { params }: IdContext) {
  return handle(req, async () => {
    const user = await authService.requireUser(req);
    await checkUserLimit(user.id, "delete");

    const rawId = (await params).id;
    const id = Number(rawId);

    if(
      !Number.isSafeInteger(id)
      || id < 1
      || String(id) !== rawId
    ) {
      throw invalidParams("Invalid ID.");
    }

    await commentService.deleteComment(user, id);

    return new Response(null, { status: 204 });
  });
}
