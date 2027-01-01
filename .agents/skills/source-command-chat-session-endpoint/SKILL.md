---
name: "source-command-chat-session-endpoint"
description: "Migrated source command `chat-session-endpoint`"
---

# source-command-chat-session-endpoint

Use this skill when the user asks to run the migrated source command `chat-session-endpoint`.

## Command Template

Implement support for this chat session feature end-to-end: <FEATURE>

Work through the existing chat session stack before making changes. Read these files first:
- `apps/web/lib/chat-sessions.ts`
- `apps/web/app/api/chat/sessions/route.ts`
- `apps/web/app/api/chat/sessions/[threadId]/route.ts`
- `apps/web/app/api/chat/sessions/[threadId]/messages/route.ts`
- `apps/web/hooks/useChatSessions.ts`
- `apps/web/validations/zodSchemas.ts`

Then implement the feature across the relevant layers:
- update the persistence helpers in `apps/web/lib/chat-sessions.ts`
- add or modify the API route handlers under `apps/web/app/api/chat/sessions/`
- add or extend the necessary Zod schemas in `apps/web/validations/zodSchemas.ts`
- add or update the client mutation/query hooks in `apps/web/hooks/useChatSessions.ts`

Project-specific constraints:
- Chat session persistence uses `libsqlStorage` from `@/mastra`
- The chat resource id is `"rozebud-chat"`
- Messages are stored in the V2 format with `parts: [{ type: "text", text }]`
- Existing exported helpers in `apps/web/lib/chat-sessions.ts` include `createSession`, `addMessage`, `getSessionMessages`, `getSession`, `renameSession`, `deleteSession`, `getAllSessions`, and `clearAllSessions`
- Existing client hooks use TanStack Query and Sonner toasts

Implementation expectations:
- Keep behavior backward-compatible unless the feature explicitly requires a data shape change
- Use focused, minimal edits instead of broad refactors
- Match the current API error handling style, but prefer structured JSON errors when you touch a route
- If the feature affects list or detail views, invalidate the relevant React Query keys after mutations

After implementation, summarize:
- which files changed
- the new API surface, if any
- any migration or compatibility concerns
