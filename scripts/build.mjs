import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";
import { stripTypeScriptTypes } from "node:module";

const srcDir = new URL("../src", import.meta.url).pathname;
const outDir = new URL("../js", import.meta.url).pathname;

mkdirSync(outDir, { recursive: true });

for (const file of readdirSync(srcDir)) {
  if (!file.endsWith(".ts")) continue;
  const source = readFileSync(join(srcDir, file), "utf8");
  const stripped = stripTypeScriptTypes(source, { mode: "strip" });
  const outFile = join(outDir, `${basename(file, ".ts")}.js`);
  writeFileSync(outFile, stripped, "utf8");
}

console.log("Built src/*.ts -> js/*.js");
