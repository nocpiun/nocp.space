import { env } from "cloudflare:workers";
import { LogLevel, WorkerMailer, WorkerMailerError } from "@workermailer/smtp";
import { BindingError } from "../errors";
import { reserveMailQuota } from "./db";
import type { CommentNotification } from "./types";
import { formatCommentNotification } from "./utils";

const maxEmailsPerMinute = 5;
const maxEmailsPerDay = 100;

export async function sendCommentNotification(comment: CommentNotification) {
  const email = env.GMAIL_USER?.trim();
  const password = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

  if(!email || !password) {
    console.warn("Comment notifications are not configured.");
    return;
  }

  try {
    // Failed SMTP attempts still count toward the shared limits.
    const allowed = await reserveMailQuota(comment.id, maxEmailsPerMinute, maxEmailsPerDay);
    if(!allowed) return;

    const mailer = await WorkerMailer.connect({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      authType: "plain",
      credentials: { username: email, password },
      socketTimeoutMs: 5_000,
      responseTimeoutMs: 5_000,
      logLevel: LogLevel.NONE
    });

    try {
      await mailer.send({
        from: email,
        to: email,
        subject: "新评论提醒",
        text: formatCommentNotification(comment)
      });
    } finally {
      await mailer.close();
    }
  } catch(error) {
    if(error instanceof BindingError) {
      console.error("Failed to reserve mail quota", { commentId: comment.id });
      return;
    }

    // SMTP responses may include account details. Only log the error code.
    console.error("Failed to send comment notification", {
      commentId: comment.id,
      code: error instanceof WorkerMailerError ? error.code : "SMTP_ERROR"
    });
  }
}
