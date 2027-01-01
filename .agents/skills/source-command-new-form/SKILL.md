---
name: "source-command-new-form"
description: "Migrated source command `new-form`"
---

# source-command-new-form

Use this skill when the user asks to run the migrated source command `new-form`.

## Command Template

Create a new client form component at `apps/web/components/<COMPONENTPATH>`.

This project's preferred form direction is React Hook Form + Zod, even though some older UI examples still use local `useState`. Use the newer standard for this implementation.

Form purpose: <FORMPURPOSE>

Implementation requirements:
- Start the component with `"use client"`
- Add or extend the related schema in `apps/web/validations/zodSchemas.ts`
- Use `useForm` with `zodResolver`
- Use the shadcn form primitives from `@/components/ui/form`
- Use inputs from `@/components/ui/input`, `@/components/ui/textarea`, `@/components/ui/select`, or other matching primitives as needed
- Use `useMutation` and `useQueryClient` from `@tanstack/react-query` for submission
- Show success and error feedback with `toast.success()` and `toast.error()` from `sonner`
- Show pending state with `mutation.isPending` and `Loader2` from `lucide-react`
- Keep field labels, descriptions, and validation messages explicit
- Keep the component aligned with the project's strict TypeScript and path alias conventions

Use these files as references before implementing:
- `apps/web/components/ui/form.tsx`
- `apps/web/hooks/useChatSessions.ts`
- `apps/web/validations/zodSchemas.ts`

After creating the form, summarize:
- the schema name added or updated
- the mutation behavior
- the fields rendered by the component
