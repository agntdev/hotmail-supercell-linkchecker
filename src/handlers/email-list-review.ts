import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  mainMenuKeyboard,
  registerMainMenuItem,
} from "../toolkit/index.js";

// This boundary intentionally accepts email addresses only. Automating a sign-in
// or extracting browser/session tokens would put account credentials at risk and
// cannot run safely in the Workers deployment runtime.
registerMainMenuItem({ label: "Review email list", data: "email-list:review", order: 10 });

const composer = new Composer<Ctx>();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

const listActions = inlineKeyboard([
  [inlineButton("Try another list", "email-list:review")],
  [inlineButton("Back to menu", "email-list:cancel")],
]);

function isPrivateChat(ctx: Ctx): boolean {
  return ctx.chat?.type === "private";
}

composer.callbackQuery("email-list:review", async (ctx) => {
  await ctx.answerCallbackQuery();
  if (!isPrivateChat(ctx)) {
    await ctx.editMessageText("For privacy, open this tool in a private chat with the bot.", {
      reply_markup: inlineKeyboard([[inlineButton("Back to menu", "menu:main")]]),
    });
    return;
  }

  ctx.session.step = "awaiting_email_list";
  await ctx.editMessageText(
    "Send one email address per line.\n\nDo not send passwords, verification codes, or session tokens.",
    { reply_markup: inlineKeyboard([[inlineButton("Back to menu", "email-list:cancel")]]) },
  );
});

composer.callbackQuery("email-list:cancel", async (ctx) => {
  ctx.session.step = undefined;
  await ctx.answerCallbackQuery();
  await ctx.editMessageText("Choose an option below.", { reply_markup: mainMenuKeyboard() });
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.step !== "awaiting_email_list" || ctx.message.text.startsWith("/")) {
    return next();
  }

  if (!isPrivateChat(ctx)) {
    ctx.session.step = undefined;
    await ctx.reply("For privacy, open this tool in a private chat with the bot.");
    return;
  }

  const lines = ctx.message.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const valid = lines.filter((line) => emailPattern.test(line));
  const invalid = lines.length - valid.length;
  ctx.session.step = undefined;

  if (valid.length === 0) {
    await ctx.reply("No valid email addresses were found. Send one address per line, without passwords.", {
      reply_markup: listActions,
    });
    return;
  }

  const duplicateCount = valid.length - new Set(valid.map((email) => email.toLowerCase())).size;
  const parts = [`${valid.length} email address${valid.length === 1 ? "" : "es"} look valid.`];
  if (invalid > 0) parts.push(`${invalid} line${invalid === 1 ? " was" : "s were"} skipped.`);
  if (duplicateCount > 0) {
    parts.push(`${duplicateCount} duplicate${duplicateCount === 1 ? " was" : "s were"} found.`);
  }
  parts.push("Use official Microsoft and Supercell account pages to verify links. This bot does not sign in or retain your list.");

  await ctx.reply(parts.join("\n\n"), { reply_markup: listActions });
});

export default composer;
