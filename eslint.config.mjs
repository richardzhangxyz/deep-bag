import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "node_modules/**", "data/**", "logs/**", "next-env.d.ts"]),
  {
    rules: {
      // Three.js scene code mutates refs and objects every frame by design.
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "react/no-unknown-property": "off",
      "react-hooks/preserve-manual-memoization": "off",
    },
  },
]);
