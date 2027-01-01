/** @type {import('jest').Config} */
const path = require("path");

const babelRuntimeRoot = path.dirname(require.resolve("@babel/runtime/package.json"));

module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  transformIgnorePatterns: [
    "node_modules/(?!(.bun|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|uniwind|@rn-primitives))",
  ],
  moduleDirectories: ["node_modules", "<rootDir>/../../node_modules"],
  moduleNameMapper: {
    "^@babel/runtime/(.*)$": `${babelRuntimeRoot}/$1`,
    "^@/(.*)$": "<rootDir>/$1",
    "^@repo/ui-mobile/(.*)$": "<rootDir>/../../packages/ui-mobile/src/$1",
    "^@repo/theme/(.*)$": "<rootDir>/../../packages/theme/$1",
  },
  testPathIgnorePatterns: ["/node_modules/", "/maestro/"],
};
