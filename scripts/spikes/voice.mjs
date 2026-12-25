// Phase 0 voice test: mint a short-lived key, then time Passion's first sound. Costs a few cents.
//   node scripts/spikes/voice.mjs      sample saved to .local/passion-sample.wav
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const key = readFileSync(".env", "utf8").match(/^OPENAI_API_KEY=(.+)$/m)?.[1].trim().replace(/^["']|["']$/g, "");
const model = process.env.VOICE_MODEL ?? "gpt-realtime-2.1";
const session = {
  type: "realtime",
  model,
  instructions: "You are Passion, the AI assistant of a Nigerian unisex salon. Warm, quick, short replies, one question at a time. Match Nigerian English or Pidgin lightly. Never invent prices.",
  audio: { output: { voice: "marin" } },
};
let t = performance.now();
const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
  method: "POST",
  headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
  body: JSON.stringify({ session }),
});
const minted = await res.json();
if (!res.ok) throw new Error(`client secret: ${res.status} ${minted.error?.message?.slice(0, 200)}`);
console.log(`short-lived key: ${Math.round(performance.now() - t)}ms, valid ${Math.round(minted.expires_at - Date.now() / 1000)}s`);
t = performance.now();
const ws = new WebSocket(`wss://api.openai.com/v1/realtime?model=${model}`, { headers: { authorization: `Bearer ${minted.value}` } });
const heard = [];
let waiting;
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.type === "error") console.log("error", m.error?.message);
  waiting?.(m);
};
const until = (type, seen) => new Promise((ok, no) => {
  const timer = setTimeout(() => no(new Error(`no ${type} in 25s`)), 25_000);
  waiting = (m) => { seen?.(m); if (m.type === type) { clearTimeout(timer); ok(m); } };
});
await until("session.created");
console.log(`connected: ${Math.round(performance.now() - t)}ms`);
const firsts = [];
for (const text of ["Hello, who be this?", "I wan do my dreadlocs but I no sure which size go fit me.", "Okay, how much be retwist?"]) {
  t = performance.now();
  let first = 0;
  let words = "";
  ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text }] } }));
  ws.send(JSON.stringify({ type: "response.create" }));
  await until("response.done", (m) => {
    if (m.type === "response.output_audio.delta") {
      if (!first) first = performance.now() - t;
      heard.push(Buffer.from(m.delta, "base64"));
    }
    if (m.type === "response.output_audio_transcript.delta") words += m.delta;
  });
  firsts.push(Math.round(first));
  console.log(`first sound ${Math.round(first)}ms | ${text} -> ${words}`);
}
ws.close();
const pcm = Buffer.concat(heard);
const h = Buffer.alloc(44);
h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16);
h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(24000, 24); h.writeUInt32LE(48000, 28);
h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
mkdirSync(".local", { recursive: true });
writeFileSync(".local/passion-sample.wav", Buffer.concat([h, pcm]));
console.log(`median first sound ${firsts.sort((a, b) => a - b)[1]}ms, ${(pcm.length / 48000).toFixed(1)}s of speech`);
