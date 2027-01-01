import type { Meta, StoryObj } from "@storybook/react";

const meta: Meta = {
  title: "Welcome",
  parameters: {
    layout: "centered",
  },
};

export default meta;

type Story = StoryObj;

export const StartHere: Story = {
  render: () => (
    <div className="max-w-md space-y-2 text-sm">
      <h1 className="text-foreground text-lg font-semibold">@repo/storybook</h1>
      <p className="text-muted-foreground">
        Web and desktop catalog for <code>@repo/ui</code>. Run{" "}
        <code>bun run theme:build</code> after token changes.
      </p>
      <p className="text-muted-foreground">
        Add primitives under <code>packages/ui/src/**/*.stories.tsx</code>.
      </p>
    </div>
  ),
};
