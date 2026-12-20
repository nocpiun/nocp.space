import type { CreateCommentPayload, GetCommentsPayload } from "@/lib/services/dto";
import { waitUntil } from "cloudflare:workers";
import { siteUrl } from "@nocp/shared";
import * as authService from "@/lib/services/auth";
import * as commentService from "@/lib/services/comment";
import { invalidParams } from "@/lib/services/errors";
import { sendCommentNotification } from "@/lib/services/mail";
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

    // Local previews can run a production build with real credentials.
    if(
      import.meta.env.PROD
      && !user.isAdmin
      && new URL(req.url).origin === siteUrl
    ) {
      waitUntil(sendCommentNotification(comment));
    }

    return Response.json({ id: comment.id }, { status: 201 });
  });
}
