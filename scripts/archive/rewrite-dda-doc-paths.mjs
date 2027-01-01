/**
 * One-off: fix links after moving domain-driven-architecture → docs/domain-driven-architecture
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const hubDir = path.join(root, "docs", "domain-driven-architecture");
const fullDoc = path.join(root, "docs", "architecture", "domain-driven-architecture-full.md");

const EXCLUDE = new Set([
  "node_modules",
  "dist",
  "graphify-out",
  ".turbo",
  "coverage",
  "scripts/archive",
]);

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (EXCLUDE.has(name)) continue;
    const absolute = path.join(dir, name);
    const stat = fs.statSync(absolute);
    if (stat.isDirectory()) walk(absolute, out);
    else if (
      /\.(md|mdc|json|ts)$/i.test(name) ||
      name.endsWith(".template.md") ||
      name.endsWith(".template.json")
    )
      out.push(absolute);
  }
  return out;
}

function relTo(fromFile, targetPath) {
  let rel = path.relative(path.dirname(fromFile), targetPath).replace(/\\/g, "/");
  if (!rel.startsWith(".")) rel = `./${rel}`;
  return rel;
}

function hubPrefix(fromFile) {
  const relFile = path.relative(root, fromFile).replace(/\\/g, "/");
  if (relFile.startsWith("docs/domain-driven-architecture/")) return null;
  let prefix = path.relative(path.dirname(fromFile), hubDir).replace(/\\/g, "/");
  if (prefix === "") prefix = "docs/domain-driven-architecture";
  if (!prefix.endsWith("/")) prefix += "/";
  return prefix;
}

function rewriteFile(absolute) {
  let text = fs.readFileSync(absolute, "utf8");
  const before = text;
  const relFile = path.relative(root, absolute).replace(/\\/g, "/");
  const inHub = relFile.startsWith("docs/domain-driven-architecture/");
  const fullRel = relTo(absolute, fullDoc);

  if (inHub) {
    text = text.replaceAll("../docs/manual/", "../manual/");
    text = text.replaceAll("../docs/deployment/", "../deployment/");
    text = text.replaceAll("../docs/architecture/", "../architecture/");
    text = text.replaceAll("../docs/DESIGN.md", "../DESIGN.md");
    text = text.replaceAll("../docs/stitch/", "../stitch/");
    text = text.replaceAll("../plans/", "../../plans/");
    text = text.replaceAll("../stitch/", "../../stitch/");
    text = text.replaceAll(
      "[Domain-Driven Architecture.md](../Domain-Driven%20Architecture.md)",
      `[domain-driven-architecture-full.md](${fullRel})`,
    );
    text = text.replaceAll(
      "[Domain-Driven Architecture.md](../domain-driven-architecture-full.md)",
      `[domain-driven-architecture-full.md](${fullRel})`,
    );
    text = text.replaceAll("| `domain-driven-architecture/` |", "| `docs/domain-driven-architecture/` |");
    text = text.replaceAll("`domain-driven-architecture/` |", "`docs/domain-driven-architecture/` |");
    text = text.replaceAll("| `Domain-Driven Architecture.md`", "| `docs/architecture/domain-driven-architecture-full.md`");
    text = text.replaceAll("(`domain-driven-architecture/`)", "(`docs/domain-driven-architecture/`)");
    text = text.replaceAll("(`Domain-Driven Architecture.md`)", "(`docs/architecture/domain-driven-architecture-full.md`)");
  }

  const prefix = hubPrefix(absolute);
  if (prefix) {
    const patterns = [
      /\]\(\.\.\/\.\.\/domain-driven-architecture\//g,
      /\]\(\.\.\/domain-driven-architecture\//g,
      /\]\(domain-driven-architecture\//g,
    ];
    for (const pattern of patterns) {
      text = text.replace(pattern, `](${prefix}`);
    }
    text = text.replaceAll("@domain-driven-architecture/", "@docs/domain-driven-architecture/");
    text = text.replaceAll("`domain-driven-architecture/README.md`", "`docs/domain-driven-architecture/README.md`");
    text = text.replaceAll(
      "→ `domain-driven-architecture/README.md`",
      "→ `docs/domain-driven-architecture/README.md`",
    );
    text = text.replaceAll(
      "(domain-driven-architecture/README.md)",
      "(docs/domain-driven-architecture/README.md)",
    );
  }

  text = text.replaceAll("Domain-Driven%20Architecture.md", path.basename(fullDoc));
  text = text.replaceAll("Domain-Driven Architecture.md", "domain-driven-architecture-full.md");

  if (!inHub) {
    text = text.replace(
      /\]\([^)]*domain-driven-architecture-full\.md\)/g,
      `](${fullRel})`,
    );
  }

  text = text.replaceAll("docs/docs/domain-driven-architecture/", "docs/domain-driven-architecture/");

  if (text !== before) {
    fs.writeFileSync(absolute, text);
    return true;
  }
  return false;
}

let count = 0;
for (const file of walk(root)) {
  if (file.includes("rewrite-dda-doc-paths.mjs")) continue;
  if (rewriteFile(file)) {
    count += 1;
    console.log(path.relative(root, file));
  }
}
console.log(`updated ${count} files`);