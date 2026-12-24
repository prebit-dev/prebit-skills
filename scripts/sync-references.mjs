// Copies the public Prebit docs into the skill's references/ folder.
//   node scripts/sync-references.mjs                 from https://admin.prebit.in/docs
//   node scripts/sync-references.mjs <folder>        from a folder holding the same .md files
//   node scripts/sync-references.mjs --check [...]   change nothing, exit 1 if a copy is out of date
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://admin.prebit.in/docs";
const OUT = fileURLToPath(new URL("../skills/prebit-theme/references/", import.meta.url));
const PAGES = {
  "sections.md": "editor-sections.md",
  "template-syntax.md": "editor-template-syntax.md",
  "context-variables.md": "editor-context-variables.md",
  "theme-blocks.md": "editor-theme-blocks.md",
  "snippets.md": "editor-snippets.md",
  "theme-files.md": "editor-theme-files.md",
  "theme-variables.md": "editor-theme-variables.md",
  "assets.md": "editor-assets.md",
  "sdk.md": "prebit-sdk-prompt.md",
  "examples.md": "editor-examples.md",
  "store-design.md": "store-design.md",
  "cli-commands.md": "editor-cli-commands.md",
};

const args = process.argv.slice(2);
const check = args.includes("--check");
const folder = args.find((a) => !a.startsWith("--"));

async function read(page) {
  if (folder) return readFile(join(folder, page), "utf8");
  const res = await fetch(`${SOURCE}/${page}`);
  if (!res.ok) throw new Error(`${page}: ${res.status}`);
  return res.text();
}

let stale = 0;
for (const [file, page] of Object.entries(PAGES)) {
  const body = (await read(page))
    .replace(/\r\n/g, "\n")
    .replace(/^<!--[\s\S]*?-->\s*/, "") // the docs' own "generated" line
    .replace(/^\[Download\]\(.*\n+/m, "")
    .trim();
  if (!body.includes("# ")) throw new Error(`${page} doesn't look like a docs page`);
  const text = `<!-- Copied from ${SOURCE}/${page} by scripts/sync-references.mjs. -->\n\n${body}\n`;
  const old = await readFile(join(OUT, file), "utf8").catch(() => "");
  if (old.replace(/\r\n/g, "\n") === text) continue;
  stale++;
  console.log(`${check ? "out of date" : "updated"}: ${file}`);
  if (!check) await writeFile(join(OUT, file), text);
}
if (!stale) console.log("Everything is up to date.");
if (check && stale) process.exit(1);
