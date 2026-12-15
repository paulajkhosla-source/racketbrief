import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  // Playwright creates and removes isolated builds while testing affiliate settings.
  globalIgnores(["test-results/**", "playwright-report/**"]),
]);
