// Warns when the CV's data or template changed since the public PDF was built,
// so the website never offers a CV that disagrees with the page. Run by `npm run build`.
import { existsSync, readFileSync } from "node:fs";
import { hashFile, inputsHash } from "./inputs.js";

const saved = existsSync(hashFile) ? readFileSync(hashFile, "utf8").trim() : "";
if (saved !== inputsHash()) {
  console.warn("\n⚠ The CV PDF is out of date with src/_data. Run `npm run cv` and commit the new PDF.\n");
}
