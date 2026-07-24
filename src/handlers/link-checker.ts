import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  registerMainMenuItem,
} from "../toolkit/index.js";

// Account passwords and browser session tokens are credentials. Telegram is not
// a safe place to collect either, and Supercell does not publish an account-link
// lookup API that this bot can call on an owner's behalf. Keep the boundary
// explicit rather than accepting sensitive data and failing later.
registerMainMenuItem({ label: "Review link checks", data: "links:open", order: 20 });

const composer = new Composer<Ctx>();

const overviewKeyboard = inlineKeyboard([
  [inlineButton("View safe checklist", "links:checklist")],
  [inlineButton("Back to menu", "menu:main")],
]);

const checklistKeyboard = inlineKeyboard([
  [inlineButton("Back", "links:open")],
  [inlineButton("Back to menu", "menu:main")],
]);

const OVERVIEW =
  "Use a local, official-consent checker for your own accounts. This bot won’t accept Outlook passwords or browser session tokens, and it can’t query private Supercell account links.";

const CHECKLIST =
  "Keep the check on your own device:\n\n" +
  "1. Sign in through Microsoft’s official consent screen.\n" +
  "2. Don’t share passwords, one-time codes, or session tokens.\n" +
  "3. Export only a report you’re authorised to keep.\n" +
  "4. Review failed sign-ins for MFA, CAPTCHA, or invalid addresses.";

composer.callbackQuery("links:open", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(OVERVIEW, { reply_markup: overviewKeyboard });
});

composer.callbackQuery("links:checklist", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(CHECKLIST, { reply_markup: checklistKeyboard });
});

export default composer;
