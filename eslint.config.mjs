import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Los cinco componentes refactorizados y las capas nuevas mantienen la
    // regla desde el primer día; el resto queda exento hasta su refactor.
    files: [
      "hooks/**/*.{ts,tsx}",
      "types/**/*.{ts,tsx}",
      "app/**/capture-flow.tsx",
      "components/pairings/pairing-block.tsx",
      "app/**/service-mode.tsx",
      "components/recipe/social-video-player.tsx",
      "app/**/pending-review.tsx",
    ],
    rules: {
      "no-nested-ternary": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
