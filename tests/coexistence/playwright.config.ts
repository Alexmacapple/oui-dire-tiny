// Coexistence d'Ouï-dire et d'Ouï-dire Tiny sous une même origine. Hors de « npm test » : il faut un clone d'Ouï-dire
// construit. Lancement :
//   COEXISTENCE_REFERENCE=/chemin/du/clone npx playwright test -c tests/coexistence/playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.COEXISTENCE_PORT ?? 8795);

export default defineConfig({
  testDir: ".",
  workers: 1,
  fullyParallel: false,
  timeout: 300_000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  outputDir: "../../test-results/coexistence",
  use: { trace: "retain-on-failure" },
  webServer: {
    command: "node tests/coexistence/serveur.mjs",
    url: `http://127.0.0.1:${PORT}/oui-dire-tiny/`,
    reuseExistingServer: true,
    cwd: "../..",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Pixel 7"], launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] } },
    },
    { name: "webkit", use: { ...devices["iPhone 12 Pro Max"] } },
  ],
});
