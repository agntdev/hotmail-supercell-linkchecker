import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard, registerMainMenuItem } from "../toolkit/index.js";

// This bot deliberately does not accept Hotmail passwords, session cookies, or
// account lists. Those are authentication secrets and the requested checker is
// a local, owner-operated tool. Telegram is used only to guide the owner through
// the local workflow; no account or report data is retained here.
registerMainMenuItem({ label: "Check Supercell links", data: "link-checker:open", order: 10 });

const composer = new Composer<Ctx>();

const START =
  "Check your accounts with the local tool.\n\n" +
  "Keep input.txt, passwords, session tokens, and reports on your own device.";

const PREPARE =
  "Create input.txt beside your local tool.\n" +
  "Put one Outlook or Hotmail address on each line.\n\n" +
  "Don't send passwords or account lists to this chat.";

const RUN =
  "Run the local checker from its own folder.\n" +
  "Choose its concurrency and output filename there.\n\n" +
  "If Microsoft asks for CAPTCHA or MFA, complete it in the local browser and rerun only with the account owner's permission.";

const REPORT =
  "Your local report should include the address, login result, token status, linked games, Supercell IDs, any error, and the time checked.\n\n" +
  "The bot doesn't receive or store that report.";

function checkerKeyboard() {
  return inlineKeyboard([
    [inlineButton("Prepare input.txt", "link-checker:prepare")],
    [inlineButton("Run local checker", "link-checker:run")],
    [inlineButton("View report format", "link-checker:report")],
    [inlineButton("Back to menu", "menu:main")],
  ]);
}

async function show(ctx: Ctx, text: string, includeMenu = false): Promise<void> {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(text, {
    reply_markup: includeMenu
      ? checkerKeyboard()
      : inlineKeyboard([
          [inlineButton("Back", "link-checker:open")],
          [inlineButton("Back to menu", "menu:main")],
        ]),
  });
}

composer.callbackQuery("link-checker:open", (ctx) => show(ctx, START, true));
composer.callbackQuery("link-checker:prepare", (ctx) => show(ctx, PREPARE));
composer.callbackQuery("link-checker:run", (ctx) => show(ctx, RUN));
composer.callbackQuery("link-checker:report", (ctx) => show(ctx, REPORT));

export default composer;
