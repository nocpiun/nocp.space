import * as authService from "@/lib/services/auth";
import * as commentService from "@/lib/services/comment";
import type { CreateCommentPayload, GetCommentsPayload } from "@/lib/services/dto";
import { invalidParams } from "@/lib/services/errors";
import { checkUserLimit } from "@/lib/services/rate-limit";
import { handle, getRequestBody } from "../http";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return handle(req, async () => {
    const params = new URL(req.url).searchParams;

    const sort = params.get("sort") ?? undefined;

    if(
      sort !== undefined
      && sort !== "latest"
      && sort !== "oldest"
    ) {
      throw invalidParams("Invalid sort.");
    }

    const rawParentId = params.get("parentId");
    const parentId = rawParentId === null ? undefined : Number(rawParentId);

    if(
      parentId !== undefined
      && (
        !Number.isSafeInteger(parentId)
        || parentId < 1
        || String(parentId) !== rawParentId
      )
    ) {
      throw invalidParams("Invalid ID.");
    }

    const payload: GetCommentsPayload = {
      thread: params.get("thread") ?? "",
      parentId,
      sort
    };

    const user = await authService.getCurrentUser(req);
    const comments = await commentService.getComments({ ...payload, userId: user?.id });

    return Response.json(comments);
  });
}

export function POST(req: Request) {
  return handle(req, async () => {
    const user = await authService.requireUser(req);
    await checkUserLimit(user.id, "create");

    const payload = await getRequestBody<CreateCommentPayload>(req);
    const comment = await commentService.createComment(user, payload);

    return Response.json(comment, { status: 201 });
  });
}
