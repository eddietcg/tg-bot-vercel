# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Telegram-to-Lark webhook bridge on Vercel Functions: Telegram update → `api/prod.js` or `api/error.js` → `sendMessage()` in `lib/lark.js` (classify, parse, build card) → Lark incoming webhook, plus an optional direct message to the reporter via `lib/lark_bot.js`.

## Verifying changes

Run tests with `npm test` (`node --test`; one file: `node --test lib/lark.test.js`). There is no build or lint script. Format with `npx prettier --write <files>`; the husky/lint-staged config is not wired up, so nothing formats on commit.

Dry-run a message: `sendMessage` logs the card JSON before posting, so a closed local port shows the result without reaching Lark. Run it without loading `.env`, which also keeps the reporter direct message from firing. `ECONNREFUSED` at the end is the expected outcome.

```bash
LARK_WEBHOOK_URL=http://127.0.0.1:9 node --input-type=module -e '
import { sendMessage } from "./lib/lark.js";
await sendMessage({ text: "header\nProd WPS test\nline = 1" }).catch((e) => console.log(e.message));'
```

To run with real credentials, use `node --env-file=.env`: `dotenv` is installed but never imported.

## Node version

`.nvmrc` pins the exact local version; `engines.node` selects the Vercel runtime, which accepts a major version only. Bump both together.

## Routing

`vercel.json` prefixes every path with `/api/`, so the deployed webhooks are `/prod` and `/error`. The two handlers are near-copies: a change to one usually belongs in the other.

## Message types

`detectMessageType()` matches hardcoded substrings and the first match wins, so branch order matters. Unmatched text is rejected and never forwarded.

Adding a type touches `MESSAGE_TYPES`, `TEMPLATE_COLORS`, `detectMessageType()`, and `parse()` (each type strips its own header lines), plus `getTitle()` if the title is not simply the first non-empty of lines 1–2.

## Gotchas

- **Failures are silent to Telegram.** Handlers return 200 even when forwarding to Lark fails, so Telegram does not retry; the error exists only in the function logs.
- **Lark reports errors in the body.** Its open API can answer HTTP 200 with a non-zero `code`; pass the body through `assertLarkOk()`.
- **`formatDateTime()` assumes a UTC server.** It adds 8 hours to local time, so output is right on Vercel and 8 hours ahead on a UTC+8 machine.
- **Await everything before responding.** The function can be frozen once the response is sent, so un-awaited work may never finish.

## Environment variables

- `LARK_WEBHOOK_URL`: default webhook.
- `LARK_WEBHOOK_URL_<TYPE>`: used when `sendMessage` receives a `type` (`api/error.js` passes `"error"`). There is no fallback to the default; a missing one fails with `Invalid URL`.
- `LARK_APP_ID`, `LARK_APP_SECRET`: app credentials for direct messages.
- `<reporter>`: maps a reporter to the email that gets the direct message. The key is the lowercased `REPORTER` value, then the part before its first `.` (`John.Doe` → `john.doe`, then `john`).
