jest.mock("expo-router", () => ({
  useRouter: () => ({
    replace: jest.fn(),
    push: jest.fn(),
  }),
}));

jest.mock("@repo/ui-mobile/hooks/use-theme-fonts", () => ({
  useThemeFonts: () => ({ fontsLoaded: true }),
}));
