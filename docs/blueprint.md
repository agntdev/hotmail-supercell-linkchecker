# Hotmail Supercell Link Checker — Bot specification

**Archetype:** custom

**Voice:** professional and concise — write every user-facing message, button label, error, and empty state in this voice.

A local Python tool that automatically logs into Hotmail/Outlook accounts from a provided list, checks if they're linked to official Supercell games (Clash of Clans, Clash Royale), and generates a CSV/TXT report with results.

> This is the complete contract for the bot. Implement EVERY entry point, flow, feature, integration, and edge case below. The completeness review checks the bot against this document after each build pass.

## Primary audience

- single owner/operator of Hotmail accounts

## Success criteria

- Generates a CSV/TXT report showing which accounts are linked to Supercell games

## Entry points

Every feature must be reachable from the bot's command/button surface (button-first; only /start and /help are slash commands).

- **/start** (command, actor: user, command: /start) — Open the main menu

## Flows

### Check Supercell links
_Trigger:_ /start

1. Place input.txt with email list in tool folder
2. Run tool with CLI flags
3. Automate Hotmail login for each account
4. Extract session tokens
5. Query Supercell endpoints for game links
6. Generate CSV/TXT report

_Data touched:_ Account list, Session tokens, Supercell linkage results

## Data entities

Durable data (must survive a restart) uses the toolkit's persistent store, never in-memory maps.

- **Account list** _(retention: none)_ — TXT file with one email per line for processing
  - fields: email, optional_password
- **Session token** _(retention: session)_ — Authentication token obtained after Hotmail login
  - fields: token_value, expiry_time
- **Supercell linkage result** _(retention: none)_ — Whether account is linked to Supercell games
  - fields: linked, games, account_ids, metadata
- **Report data** _(retention: persistent)_ — CSV/TXT output with results for each account
  - fields: email, login_result, token_obtained, linked_games, supercell_ids, error_message, checked_at

## Integrations

- **Telegram** (required) — Bot API messaging
Call external APIs against their real contract (correct endpoints, ids, params); credentials from env. Do not fake responses.

## Owner controls

- Provide input.txt with email list
- Configure concurrency level via CLI
- Specify output filename via CLI

## Notifications

- Results saved to local CSV/TXT files after processing

## Permissions & privacy

- Only checks accounts explicitly provided by the owner
- No remote storage or telemetry

## Edge cases

- Failed login attempts due to CAPTCHA or MFA
- Network errors during Supercell API queries
- Invalid email format in input.txt

## Required tests

- Verify CSV/TXT report generation with sample input
- Test parallel processing with different concurrency levels
- Validate Supercell linkage detection for both game types

## Assumptions

- Owner provides valid email list in input.txt
- Owner has necessary permissions for all checked accounts
- Supercell API endpoints remain stable
