// Copies the public Prebit docs into each skill's references/ folder.
//   node scripts/sync-references.mjs              every skill, from the live docs
//   node scripts/sync-references.mjs <folder>     the theme skill, from a folder holding the same .md files
//   node scripts/sync-references.mjs --check      change nothing, exit 1 if a copy is out of date
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const THEME_DOCS = "https://admin.prebit.in/docs";
const DEV_DOCS = "https://docs.prebit.in";

const SKILLS = [
  {
    name: "prebit-theme",
    url: (page) => `${THEME_DOCS}/${page}`,
    tidy: (text) => text.replace(/^\[Download\]\(.*\n+/m, ""),
    pages: {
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
    },
  },
  {
    name: "prebit-developer",
    url: (page) => `${DEV_DOCS}/llms.mdx/docs/${page}/content.md`,
    tidy: tidyDevDocs,
    pages: {
      "store-api.md": "store-api",
      "store-api-reference.md": "store-api-reference",
      "sdk.md": "sdk",
      "errors.md": "errors",
      "authentication.md": "authentication",
      "oauth.md": "oauth",
      "webhooks.md": "webhooks",
      "publishing.md": "publishing",
      "review-process.md": "review-process",
      "embedded-apps.md": "embedded-apps",
      "app-blocks.md": "app-blocks",
      "extension-runtime.md": "extension-runtime",
      "app-proxy.md": "app-proxy",
      "boron-getting-started.md": "boron/getting-started",
      "boron-server.md": "boron/server",
      "boron-client.md": "boron/client",
      "boron-components.md": "boron/components",
      "boron-actions.md": "boron/actions",
      "boron-analytics.md": "boron/analytics",
    },
  },
];

/** The site's own Markdown, without the parts only the site needs: heading ids, comments, table padding and links with no host. */
function tidyDevDocs(text) {
  return text
    .replace(/^(# .+?) \(\/docs[^)]*\)$/m, "$1")
    .replace(/^\{\/\*[\s\S]*?\*\/\}\s*/gm, "")
    .replace(/^(#{2,6} .+?) \[#[^\]]*\]$/gm, "$1")
    .replace(/^\|.*\|$/gm, (row) => row.replace(/ {2,}/g, " ").replace(/-{4,}/g, "---"))
    .replace(/\]\(\/docs/g, `](${DEV_DOCS}/docs`)
    .replace(/\n{3,}/g, "\n\n");
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const folder = args.find((a) => !a.startsWith("--"));

async function read(url, page) {
  if (folder) return readFile(join(folder, page), "utf8");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.text();
}

async function syncPage(skill, file, page) {
  const url = skill.url(page);
  const raw = (await read(url, page)).replace(/\r\n/g, "\n").replace(/^<!--[\s\S]*?-->\s*/, ""); // the docs' own "generated" line
  const body = skill.tidy(raw).trim();
  if (!body.includes("# ")) throw new Error(`${url} doesn't look like a docs page`);
  const path = fileURLToPath(new URL(`../skills/${skill.name}/references/${file}`, import.meta.url));
  const text = `<!-- Copied from ${url} by scripts/sync-references.mjs. -->\n\n${body}\n`;
  const old = await readFile(path, "utf8").catch(() => "");
  if (old.replace(/\r\n/g, "\n") === text) return false;
  console.log(`${check ? "out of date" : "updated"}: ${skill.name}/${file}`);
  if (!check) {
    await mkdir(join(path, ".."), { recursive: true });
    await writeFile(path, text);
  }
  return true;
}

const work = SKILLS.filter((s) => !folder || s.name === "prebit-theme").flatMap((s) => Object.entries(s.pages).map(([file, page]) => syncPage(s, file, page)));
const stale = (await Promise.all(work)).filter(Boolean).length;
if (!stale) console.log("Everything is up to date.");
if (check && stale) process.exit(1);
