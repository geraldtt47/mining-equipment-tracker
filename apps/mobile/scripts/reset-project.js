#!/usr/bin/env node

/**
 * Moves selected app directories to app-example and scaffolds a minimal Expo Router app/.
 * Remove this script from package.json if you do not need reset functionality.
 */

const fs = require("fs");
const path = require("path");
const readline = require("readline");

const root = process.cwd();
const movableDirs = ["app", "components", "hooks", "constants", "scripts"];
const exampleDir = "app-example";

const indexContent = `import { Text, View } from "react-native";

export default function Index() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Edit app/index.tsx to edit this screen.</Text>
    </View>
  );
}
`;

const layoutContent = `import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack />;
}
`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function resetProject(shouldMoveExisting) {
  const exampleDirPath = path.join(root, exampleDir);

  if (shouldMoveExisting) {
    if (fs.existsSync(exampleDirPath)) {
      await fs.promises.rm(exampleDirPath, { recursive: true, force: true });
    }
    await fs.promises.mkdir(exampleDirPath, { recursive: true });

    for (const dir of movableDirs) {
      const sourcePath = path.join(root, dir);
      if (!fs.existsSync(sourcePath)) {
        continue;
      }
      await fs.promises.rename(sourcePath, path.join(exampleDirPath, dir));
    }
  }

  const appDir = path.join(root, "app");
  await fs.promises.mkdir(appDir, { recursive: true });
  await fs.promises.writeFile(path.join(appDir, "index.tsx"), indexContent);
  await fs.promises.writeFile(path.join(appDir, "_layout.tsx"), layoutContent);

  console.log("Project reset complete.");
}

rl.question("Move existing files to /app-example? (Y/n): ", (answer) => {
  const shouldMoveExisting = (answer.trim().toLowerCase() || "y") === "y";
  resetProject(shouldMoveExisting)
    .catch((error) => {
      console.error(`Error resetting project: ${error}`);
      process.exitCode = 1;
    })
    .finally(() => rl.close());
});
