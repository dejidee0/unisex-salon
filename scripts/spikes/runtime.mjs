// Measures streaming and WebSockets against a running spike-runtime function.
//   node scripts/spikes/runtime.mjs http://localhost:8000
//   node scripts/spikes/runtime.mjs https://<ref>.supabase.co/functions/v1/spike-runtime
const base = (process.argv[2] ?? "http://localhost:8000").replace(/\/$/, "");
const seconds = Number(process.argv[3] ?? 10);

async function testStream() {
  const started = performance.now();
  const res = await fetch(`${base}/stream?seconds=${seconds}`);
  if (!res.ok || !res.body) throw new Error(`stream: HTTP ${res.status}`);
  const arrivals = [];
  const decoder = new TextDecoder();
  let pending = "";
  for await (const chunk of res.body) {
    pending += decoder.decode(chunk, { stream: true });
    const events = pending.split("\n\n");
    pending = events.pop() ?? "";
    for (const _ of events) arrivals.push(performance.now() - started);
  }
  const spread = arrivals.at(-1) - arrivals[0];
  return {
    pass: arrivals.length === seconds + 1 && spread > seconds * 900,
    events: arrivals.length,
    firstEventMs: Math.round(arrivals[0]),
    spreadMs: Math.round(spread),
  };
}

async function testSocket(rounds = 20) {
  const ws = new WebSocket(`${base.replace(/^http/, "ws")}/ws`);
  const next = () =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("socket: no reply in 10s")), 10_000);
      ws.onmessage = (e) => (clearTimeout(timer), resolve(e.data));
      ws.onerror = () => (clearTimeout(timer), reject(new Error("socket: connection failed")));
    });
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("socket: could not connect"));
  });
  const times = [];
  for (let i = 0; i < rounds; i++) {
    const sent = performance.now();
    const reply = next();
    ws.send(String(i));
    if ((await reply) !== `echo:${i}`) throw new Error("socket: wrong reply");
    times.push(performance.now() - sent);
  }
  ws.close();
  times.sort((a, b) => a - b);
  return { pass: true, rounds, medianMs: +times[rounds >> 1].toFixed(1), worstMs: +times.at(-1).toFixed(1) };
}

const results = await Promise.allSettled([testStream(), testSocket()]);
let failed = false;
["stream", "socket"].forEach((name, i) => {
  const r = results[i];
  const value = r.status === "fulfilled" ? r.value : { pass: false, error: r.reason.message };
  failed ||= !value.pass;
  console.log(name, JSON.stringify(value));
});
process.exitCode = failed ? 1 : 0;
