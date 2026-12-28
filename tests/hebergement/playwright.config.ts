// Essais de l'hébergement des modèles contre les vrais fichiers de Hugging Face. Hors de « npm test » : ils sortent
// du poste et téléchargent plusieurs fois les fichiers du modèle dans chaque navigateur, jusqu'à 68 Mo par essai. Le site doit être construit et le miroir local présent.
//   npx playwright test -c tests/hebergement/playwright.config.ts
import { defineConfig, devices } from "@playwright/test";
import { ISOLATED } from "../../scripts/ports.ts";

export default defineConfig({
  testDir: ".",
  workers: 1,
  fullyParallel: false,
  timeout: 10 * 60_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  outputDir: "../../test-results/hebergement",
  use: { trace: "retain-on-failure" },
  webServer: {
    command: "node scripts/serve.mjs",
    url: ISOLATED,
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
