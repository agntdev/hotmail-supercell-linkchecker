import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  registerMainMenuItem,
} from "../toolkit/index.js";

// This bot deliberately does not accept mailbox passwords, session cookies, or
// account lists. Those are authentication secrets and a Telegram chat is not a
// suitable place to process them. Keep the boundary discoverable from /start.
registerMainMenuItem({
  label: "Security notice",
  data: "security:notice",
  order: 10,
});

const composer = new Composer<Ctx>();

const NOTICE =
  "This bot can't collect Hotmail passwords, session tokens, or account lists.\n\n" +
  "Use the official Microsoft and Supercell account pages to review linked games and account security.";

const backToMenu = inlineKeyboard([[inlineButton("Back to menu", "menu:main")]]);

composer.callbackQuery("security:notice", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(NOTICE, { reply_markup: backToMenu });
});

export default composer;
