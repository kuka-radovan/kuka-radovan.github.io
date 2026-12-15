import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["_site/"] }, // build output: its scripts are copies of src/
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["worker/**/*.js"],
    languageOptions: { globals: globals.worker },
  },
  {
    files: ["eleventy.config.js", "eslint.config.js", "scripts/**/*.js"],
    languageOptions: { globals: globals.node },
  },
];
