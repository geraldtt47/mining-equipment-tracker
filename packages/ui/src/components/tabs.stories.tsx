import type { Meta, StoryObj } from "@storybook/react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const meta: Meta<typeof Tabs> = {
  title: "Primitives/Tabs",
  component: Tabs,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Tabs>;
export const Default: Story = {
  render: () => (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="analytics">Analytics</TabsTrigger>
        <TabsTrigger value="reports">Reports</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <p className="text-muted-foreground text-sm">Overview content.</p>
      </TabsContent>
      <TabsContent value="analytics">
        <p className="text-muted-foreground text-sm">Analytics content.</p>
      </TabsContent>
      <TabsContent value="reports">
        <p className="text-muted-foreground text-sm">Reports content.</p>
      </TabsContent>
      <TabsContent value="settings">
        <p className="text-muted-foreground text-sm">Settings content.</p>
      </TabsContent>
    </Tabs>
  ),
}
