# CLAUDE.md

AI-ERP for "איי.איי אלקטרוניקה": n8n workflows + Airtable + a React app. Answer the owner in Hebrew.

## Where things live
- **Logic lives in n8n**, not in this repo. `workflows/*.json` are scrubbed exports. Edit the live workflow (n8n MCP), publish, then re-export.
- `app/`: React 19 + Vite + TypeScript. `#/` showcase, `#/shop` store, `#/app/...` admin. No key = demo mode (`app/src/lib/demo.ts`).
- The app talks only to WF13 (`POST /webhook/ai-erp`, header `x-api-key`). The store's lead form posts to WF21 (public, validated).
- `PLAN.md` and `reference/` are private (gitignored).

## Rules
- **Never commit secrets.** Before any commit, grep for the owner chat ID, the Airtable Base ID (`app...`), credential IDs, Drive IDs, the n8n host in `workflows/`, and tokens. Exports use `YOUR_...` placeholders.
- Tokens and API keys are entered by the owner in n8n credentials. Never ask for them in chat and never hardcode them.
- Commit or push only when asked.
- **Prices include VAT** (Products.Price, Orders.Items). VAT = total × 18/118. `Amount` = pre-VAT.
- Invoice numbers come only from Postgres `invoice_counter` (WF1). Never number invoices anywhere else.
- Airtable has a monthly API quota: read only what a screen or agent needs.
- If prices change in Airtable Products, update `CATALOG` in `app/src/pages/Shop.tsx` too.

## n8n gotchas learned here
- Telegram node: set `additionalFields.parse_mode: 'HTML'` explicitly (the default isn't sent). The trigger needs `callback_query` in `updates` for buttons.
- Deterministic steps (customer verification, button routing) go through a Switch → sub-workflow. Don't leave them to the AI agent: it answers from Postgres chat memory instead of calling the tool.
- Large `update_workflow` batches can fail JSON parsing; split them. `setNodeParameter` can't append past an array's end; set the whole array.

## Commands
```bash
cd app && npm run dev     # localhost:5173
cd app && npm test        # vitest: VAT, items, payroll
cd app && npm run build
```
