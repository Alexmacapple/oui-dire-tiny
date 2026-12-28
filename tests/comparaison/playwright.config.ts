// Comparaison de deux apps (Ouï-dire et Ouï-dire Tiny) sur le même corpus, dans les mêmes navigateurs que la suite.
// Hors de « npm test » : chaque app est servie à part, par son propre serveur, avant le lancement. Mode d'emploi :
// docs/comparaison-moteurs.md, section « Refaire la mesure ».
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  workers: 1,
  fullyParallel: false,
  timeout: 3 * 60 * 60 * 1000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  outputDir: "../../test-results/comparaison",
  projects: [
    {
      name: "chromium",
      use: { ...devices["Pixel 7"], launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] } },
    },
    { name: "webkit", use: { ...devices["iPhone 12 Pro Max"] } },
  ],
});
