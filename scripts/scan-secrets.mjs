// Blocks secrets from entering git. Never prints a secret, only where it was found.
//   node scripts/scan-secrets.mjs --staged     staged content (pre-commit hook)
//   node scripts/scan-secrets.mjs --tracked    every tracked file (CI)
//   node scripts/scan-secrets.mjs --dir <path> built output, e.g. web/.next/static
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";

const PATTERNS = [
  ["Supabase secret key", /sb_secret_[A-Za-z0-9_-]{20,}/],
  ["Supabase access token", /\bsbp_[a-f0-9]{40}\b/],
  ["OpenAI key", /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/],
  ["Paystack secret key", /\bsk_(?:live|test)_[A-Za-z0-9]{20,}/],
  ["Brevo key", /\bxkeysib-[a-f0-9]{32,}/],
  ["Private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["Service-role JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/],
  ["Database URL with password", /postgres(?:ql)?:\/\/[^:\s/]+:[^@\s[\]<>$]{6,}@(?!localhost|127\.0\.0\.1)/],
];

// Values that are meant to be public. Everything else in .env is treated as secret.
const PUBLIC_NAMES = /^(NEXT_PUBLIC_|SUPABASE_URL$|SUPABASE_PUBLISHABLE_KEY$)/;

const git = (...args) => execFileSync("git", args, { maxBuffer: 1 << 28 });
const root = git("rev-parse", "--show-toplevel").toString().trim();

function localSecrets() {
  const file = join(root, ".env");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\s]+)"?/))
    .filter((m) => m && !PUBLIC_NAMES.test(m[1]) && m[2].length >= 12)
    .map((m) => [`value of ${m[1]} from .env`, m[2]]);
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function* inputs() {
  const [mode, dir] = process.argv.slice(2);
  if (mode === "--dir") {
    if (!dir || !existsSync(dir)) throw new Error(`Directory not found: ${dir}`);
    for (const path of walk(dir)) yield [path, readFileSync(path)];
    return;
  }
  if (mode !== "--staged" && mode !== "--tracked") throw new Error("Use --staged, --tracked or --dir <path>");
  const list =
    mode === "--staged"
      ? git("diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z")
      : git("ls-files", "-z", "--full-name", ":/");
  for (const path of list.toString().split("\0").filter(Boolean)) {
    yield [path, git("show", `:${path}`)];
  }
}

const secrets = localSecrets();
const findings = [];
let count = 0;

for (const [path, buffer] of inputs()) {
  count++;
  const name = basename(path);
  if (/^\.env(\..+)?$|\.env$/.test(name) && !name.endsWith(".example")) {
    findings.push(`${path}: environment file`);
    continue;
  }
  buffer
    .toString("utf8")
    .split("\n")
    .forEach((line, i) => {
      for (const [label, re] of PATTERNS) if (re.test(line)) findings.push(`${path}:${i + 1}: ${label}`);
      for (const [label, value] of secrets) if (line.includes(value)) findings.push(`${path}:${i + 1}: ${label}`);
    });
}

if (findings.length) {
  console.error(`Secret scan FAILED (values hidden):\n  ${[...new Set(findings)].join("\n  ")}`);
  process.exit(1);
}
console.log(`Secret scan passed: ${count} files, ${PATTERNS.length} patterns, ${secrets.length} local values.`);
