---
name: "source-command-new-mastra-tool"
description: "Migrated source command `new-mastra-tool`"
---

# source-command-new-mastra-tool

Use this skill when the user asks to run the migrated source command `new-mastra-tool`.

## Command Template

Create a new Mastra tool file at `apps/web/mastra/tools/<TOOLFILENAME>.ts`.

Use `apps/web/mastra/tools/weather-tool.ts` as the reference pattern. Match the existing project style:
- Import `createTool` from `@mastra/core/tools`
- Import `z` from `zod`
- Export the tool as `export const <TOOLNAME> = createTool({ ... })`
- Include an `id`, `description`, `inputSchema`, `outputSchema`, and async `execute`
- Define `inputSchema` and `outputSchema` with `z.object({...})`
- Destructure values from the input inside `execute`
- Keep helper functions in the same file if they are only used by this tool

Tool purpose: <TOOLPURPOSE>

Implementation requirements:
- Use clear field descriptions in the Zod schemas where useful
- Keep the output schema explicit and flat unless nesting is required
- Follow the `weatherTool` pattern where `execute` calls a helper function when that improves readability
- Keep the implementation in strict TypeScript with project import aliases where appropriate
- Do not modify `apps/web/mastra/index.ts` or any agent files; only create the tool file

Before writing the file, read:
- `apps/web/mastra/tools/weather-tool.ts`
- `apps/web/mastra/index.ts`

After generating the file, summarize:
- the exported tool name
- the input fields
- the output fields
