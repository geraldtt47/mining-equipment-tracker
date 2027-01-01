---
name: "source-command-new-api-route"
description: "Migrated source command `new-api-route`"
---

# source-command-new-api-route

Use this skill when the user asks to run the migrated source command `new-api-route`.

## Command Template

Create a new Next.js App Router API route at `apps/web/app/api/<ROUTEPATH>/route.ts`.

Use these files as the reference patterns:
- `apps/web/app/api/chat/sessions/route.ts`
- `apps/web/app/api/chat/sessions/[threadId]/route.ts`
- `apps/web/app/api/chat/route.ts` when the route needs streaming behavior

Route purpose: <ROUTEPURPOSE>
HTTP method focus: <HTTPMETHOD>

Implementation requirements:
- Use `NextRequest` and `NextResponse` from `next/server` when request parsing is needed
- Wrap async logic in `try/catch`
- Return structured JSON errors shaped like `{ error, code, message }`
- Use appropriate status codes: `400` for validation, `404` for not found, `500` for server errors, `201` for successful creation
- If request body validation is needed, add or extend the relevant Zod schema in `apps/web/validations/zodSchemas.ts`
- Keep validation and parsing explicit; do not assume the request body shape
- If the route uses dynamic params, follow the project pattern and type params as `Promise<{ paramName: string }>` then await them inside the handler
- Keep the implementation consistent with strict TypeScript and existing import aliases

Before writing code, read the referenced route files and `apps/web/validations/zodSchemas.ts`.

If this route needs a client-side integration point, mention which hook or caller should likely live in `apps/web/hooks/` after the route is created.
