import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compile } from "@tailwindcss/node";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const shared = {
  bundle: true,
  minify: true,
  nodePaths: [process.cwd() + "/node_modules"],
  jsx: "automatic",
};
await build({
  ...shared,
  entryPoints: ["core.ts"],
  platform: "node",
  outfile: "core.cjs",
});
const ui = await build({
  ...shared,
  entryPoints: ["board.tsx"],
  platform: "browser",
  write: false,
  define: { "process.env.NODE_ENV": '"production"' },
});
const css = readFileSync("../src/web/styles/source.css", "utf8")
  .replace(/^@import '@uiw.*$/gm, "")
  .replace(/@font-face\s*\{[^}]*\}/g, "");
const compiler = await compile(css, { base: process.cwd(), onDependency() {} });
const candidates = new Set();
for (const p of [
  ...readdirSync("../src/web/components")
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => "../src/web/components/" + f),
  "board.tsx",
]) {
  for (const token of readFileSync(p, "utf8").match(/[\w:/.[\]%()-]+/g) || [])
    candidates.add(token);
}
writeFileSync(
  "view.cjs",
  "module.exports=" +
    JSON.stringify({
      script: ui.outputFiles[0].text,
      style: compiler.build([...candidates]) + readFileSync("editor-theme.css", "utf8"),
    }) +
    ";\n",
);
