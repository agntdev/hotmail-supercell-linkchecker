import { Composer, InputFile } from "grammy";
import type { Ctx } from "../bot.js";
import { now } from "../clock.js";
import {
  inlineButton,
  inlineKeyboard,
  registerMainMenuItem,
} from "../toolkit/index.js";

registerMainMenuItem({ label: "Create report", data: "report:start", order: 10 });

const composer = new Composer<Ctx>();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const ACCOUNT_PROMPT =
  "Send the account emails, one per line.\n\n" +
  "Use email addresses only — never send passwords, one-time codes, or session tokens.";
const RESULTS_PROMPT =
  "Paste one result per line in this format:\n" +
  "email | login result | linked games | Supercell IDs | error\n\n" +
  "Use ‘none’ for no linked games or IDs. Include only results from accounts you are authorized to audit.";

type AuditResult = {
  email: string;
  loginResult: string;
  games: string;
  ids: string;
  error: string;
};

function backKeyboard() {
  return inlineKeyboard([[inlineButton("Back to menu", "menu:main")]]);
}

function resultsKeyboard() {
  return inlineKeyboard([
    [inlineButton("Enter audit results", "report:results")],
    [inlineButton("Cancel", "report:cancel")],
  ]);
}

function clearFlow(ctx: Ctx) {
  ctx.session.reportStep = undefined;
  ctx.session.accountEmails = undefined;
}

function csvField(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function parseAccounts(text: string): { emails: string[]; invalid: string[] } {
  const seen = new Set<string>();
  const invalid: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const email = raw.trim().toLowerCase();
    if (!email) continue;
    if (!EMAIL.test(email)) invalid.push(raw.trim());
    else seen.add(email);
  }
  return { emails: [...seen], invalid };
}

function parseResults(text: string, accounts: readonly string[]): { results: AuditResult[]; errors: string[] } {
  const allowed = new Set(accounts);
  const byEmail = new Map<string, AuditResult>();
  const errors: string[] = [];

  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    if (!raw.trim()) continue;
    const fields = raw.split("|").map((field) => field.trim());
    if (fields.length !== 5) {
      errors.push(`Line ${index + 1} needs five fields.`);
      continue;
    }
    const [emailRaw, loginResult, games, ids, error] = fields;
    const email = emailRaw.toLowerCase();
    if (!EMAIL.test(email) || !allowed.has(email)) {
      errors.push(`Line ${index + 1} has an email that is not in your list.`);
      continue;
    }
    if (!loginResult) {
      errors.push(`Line ${index + 1} needs a login result.`);
      continue;
    }
    if (!games) {
      errors.push(`Line ${index + 1} needs linked games or ‘none’.`);
      continue;
    }
    byEmail.set(email, { email, loginResult, games, ids: ids || "none", error: error || "" });
  }

  const results = accounts.map(
    (email) =>
      byEmail.get(email) ?? {
        email,
        loginResult: "not supplied",
        games: "not checked",
        ids: "not supplied",
        error: "No authorized audit result was supplied.",
      },
  );
  return { results, errors };
}

function reportCsv(results: readonly AuditResult[], checkedAt: string): string {
  const header = [
    "email",
    "login_result",
    "token_obtained",
    "linked_games",
    "supercell_ids",
    "error_message",
    "checked_at",
  ];
  const rows = results.map((result) =>
    [
      result.email,
      result.loginResult,
      "not collected",
      result.games,
      result.ids,
      result.error,
      checkedAt,
    ]
      .map(csvField)
      .join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

function reportText(results: readonly AuditResult[], checkedAt: string): string {
  return results
    .map((result) => {
      const detail = result.error ? ` Error: ${result.error}` : "";
      return `${result.email}: ${result.loginResult}; games: ${result.games}; IDs: ${result.ids}; checked: ${checkedAt}.${detail}`;
    })
    .join("\n");
}

composer.callbackQuery("report:start", async (ctx) => {
  await ctx.answerCallbackQuery();
  clearFlow(ctx);
  ctx.session.reportStep = "awaiting_accounts";
  await ctx.editMessageText(ACCOUNT_PROMPT, { reply_markup: backKeyboard() });
});

composer.callbackQuery("report:results", async (ctx) => {
  await ctx.answerCallbackQuery();
  if (!ctx.session.accountEmails?.length) {
    await ctx.editMessageText("Your account list is no longer available. Start again from the menu.", {
      reply_markup: backKeyboard(),
    });
    return;
  }
  ctx.session.reportStep = "awaiting_results";
  await ctx.editMessageText(RESULTS_PROMPT, { reply_markup: inlineKeyboard([[inlineButton("Cancel", "report:cancel")]]) });
});

composer.callbackQuery("report:cancel", async (ctx) => {
  await ctx.answerCallbackQuery();
  clearFlow(ctx);
  await ctx.editMessageText("Report creation cancelled.", { reply_markup: backKeyboard() });
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.reportStep === "awaiting_accounts") {
    const parsed = parseAccounts(ctx.message.text);
    if (parsed.invalid.length > 0) {
      await ctx.reply("Some lines are not valid email addresses. Remove them and send the list again.", {
        reply_markup: backKeyboard(),
      });
      return;
    }
    if (parsed.emails.length === 0) {
      await ctx.reply("No email addresses found. Send one email address per line.", { reply_markup: backKeyboard() });
      return;
    }
    if (parsed.emails.length > 200) {
      await ctx.reply("Send up to 200 accounts at a time so the report stays manageable.", {
        reply_markup: backKeyboard(),
      });
      return;
    }
    ctx.session.accountEmails = parsed.emails;
    ctx.session.reportStep = undefined;
    await ctx.reply(
      `${parsed.emails.length} account${parsed.emails.length === 1 ? "" : "s"} ready. Add the authorized audit results to create the report.`,
      { reply_markup: resultsKeyboard() },
    );
    return;
  }

  if (ctx.session.reportStep === "awaiting_results") {
    const accounts = ctx.session.accountEmails ?? [];
    const parsed = parseResults(ctx.message.text, accounts);
    if (parsed.errors.length > 0) {
      await ctx.reply(`${parsed.errors[0]} Fix the list and send it again.`, {
        reply_markup: inlineKeyboard([[inlineButton("Cancel", "report:cancel")]]),
      });
      return;
    }
    const checkedAt = now().toISOString();
    const csv = reportCsv(parsed.results, checkedAt);
    const text = reportText(parsed.results, checkedAt);
    clearFlow(ctx);
    await ctx.reply("Your CSV and TXT reports are ready. They include only the results you supplied.", {
      reply_markup: backKeyboard(),
    });
    await ctx.replyWithDocument(
      new InputFile(new TextEncoder().encode(csv), "supercell-link-report.csv"),
    );
    await ctx.replyWithDocument(
      new InputFile(new TextEncoder().encode(text), "supercell-link-report.txt"),
    );
    return;
  }

  return next();
});

export default composer;
