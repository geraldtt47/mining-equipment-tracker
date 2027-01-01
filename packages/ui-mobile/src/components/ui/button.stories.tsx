import type { ButtonProps } from "@repo/ui-mobile/components/ui/button";
import { Button } from "@repo/ui-mobile/components/ui/button";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Text, View } from "react-native";

const meta = {
  title: "Primitives/Button",
  component: Button,
  decorators: [
    (Story) => (
      <View className="bg-background flex-1 p-4">
        <Story />
      </View>
    ),
  ],
} satisfies Meta<ButtonProps>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Button testID="storybook-button-default">
      <Text className="text-primary-foreground">Primary</Text>
    </Button>
  ),
};

export const Outline: Story = {
  render: () => (
    <Button variant="outline" testID="storybook-button-outline">
      <Text>Outline</Text>
    </Button>
  ),
};

export const Dark: Story = {
  render: () => (
    <View className="dark bg-background flex-1 p-4">
      <Button testID="storybook-button-dark">
        <Text className="text-primary-foreground">Dark surface</Text>
      </Button>
    </View>
  ),
};

export const Loading: Story = {
  render: () => (
    <Button loading testID="storybook-button-loading">
      <Text className="text-primary-foreground">Saving</Text>
    </Button>
  ),
};
