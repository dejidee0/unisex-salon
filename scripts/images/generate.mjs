// Makes the salon's AI pictures and keeps a spend ledger. Never exceeds the budget.
//   node scripts/images/generate.mjs [--quality high] [--size 2160x3840] [--suffix x] [--jobs 3] [--redo yes] name...
// Masters: .local/images/masters (not in git). Ledger: docs/image-ledger.jsonl (no secrets).
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { shots, style } from "./shots.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const sharp = createRequire(join(root, "web", "package.json"))("sharp");
const masters = join(root, ".local", "images", "masters");
const ledger = join(root, "docs", "image-ledger.jsonl");
mkdirSync(masters, { recursive: true });

const MODEL = process.env.IMAGE_MODEL ?? "gpt-image-2.6-sunburst";
const BUDGET = 10; // US dollars, set by the owner on 2026-12-24.
const RATE = { text: 5e-6, image: 8e-6, out: 30e-6 };

const options = { quality: "high", size: "", suffix: "", jobs: "3", redo: "" };
const names = [];
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith("--")) options[args[i].slice(2)] = args[++i];
  else names.push(args[i]);
}

const key = readFileSync(join(root, ".env"), "utf8").match(/^OPENAI_API_KEY=(.+)$/m)?.[1].trim().replace(/^["']|["']$/g, "");
if (!key) throw new Error("OPENAI_API_KEY is empty in .env");

const rows = () =>
  existsSync(ledger) ? readFileSync(ledger, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
const spent = () => rows().reduce((sum, r) => sum + r.usd, 0);
let running = 0;
let guess = Number(process.env.IMAGE_GUESS ?? 0.3); // Assumed cost of one image until a real one is measured.

async function call(shot, settings) {
  const headers = { authorization: `Bearer ${key}` };
  const signal = AbortSignal.timeout(400_000);
  if (!shot.from) {
    return fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: JSON.stringify(settings),
      signal,
    });
  }
  const form = new FormData();
  for (const [k, v] of Object.entries(settings)) form.append(k, String(v));
  // A 1024px copy of the first picture keeps the person the same and the reference cheap.
  const ref = await sharp(join(masters, `${shot.from}.webp`)).resize({ height: 1536 }).jpeg({ quality: 90 }).toBuffer();
  form.append("image[]", new Blob([ref], { type: "image/jpeg" }), `${shot.from}.jpg`);
  return fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers, body: form, signal });
}

async function make(name) {
  const shot = shots[name];
  if (!shot) return console.log(`${name}: no such shot`);
  const file = join(masters, `${name}${options.suffix}.webp`);
  if (existsSync(file) && !options.redo) return console.log(`${name}: already made`);
  if (spent() + (running + 1) * guess > BUDGET) return console.log(`${name}: SKIPPED, it could pass the $${BUDGET} budget`);
  running++;
  const size = options.size || shot.size || "2160x3840";
  const started = Date.now();
  try {
    const res = await call(shot, {
      model: MODEL,
      prompt: shot.plain ? shot.prompt : `${shot.prompt}\n\n${style}`,
      size,
      quality: options.quality,
      output_format: "webp",
      output_compression: 94,
    });
    const body = await res.json();
    if (!res.ok) {
      console.log(`${name}: HTTP ${res.status} ${body.error?.code ?? ""} ${String(body.error?.message ?? "").slice(0, 200)}`);
      return;
    }
    const bytes = Buffer.from(body.data[0].b64_json, "base64");
    writeFileSync(file, bytes);
    const u = body.usage ?? {};
    const image = u.input_tokens_details?.image_tokens ?? 0;
    const text = (u.input_tokens ?? 0) - image;
    const usd = text * RATE.text + image * RATE.image + (u.output_tokens ?? 0) * RATE.out;
    guess = Math.max(usd * 1.15, 0.02);
    const row = { name: name + options.suffix, date: new Date().toISOString().slice(0, 10), model: MODEL, size, quality: options.quality, from: shot.from, outTokens: u.output_tokens, usd: Number(usd.toFixed(5)), prompt: shot.prompt };
    appendFileSync(ledger, `${JSON.stringify(row)}\n`);
    console.log(`${row.name}: ${size} ${row.quality}, ${Math.round((Date.now() - started) / 1000)}s, ${Math.round(bytes.length / 1024)}KB, ${u.output_tokens} tokens, $${usd.toFixed(3)}`);
  } catch (e) {
    console.log(`${name}: ${e.name} ${e.message}`);
  } finally {
    running--;
  }
}

const queue = names.length ? names : Object.keys(shots);
await Promise.all(
  Array.from({ length: Number(options.jobs) }, async () => {
    while (queue.length) await make(queue.shift());
  }),
);
console.log(`Spent so far: $${spent().toFixed(2)} of $${BUDGET}`);
