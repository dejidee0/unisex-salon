// Runs one command with a local relay, for networks that cannot reach the address api.vercel.com resolves to.
// Only the route changes: the relay passes sealed bytes and TLS still checks the api.vercel.com certificate end to end.
//   node scripts/vercel-route.mjs <program> [args]
import { createServer } from "node:http";
import { connect } from "node:net";
import { spawn } from "node:child_process";
import { resolve4 } from "node:dns/promises";

const [program, ...args] = process.argv.slice(2);
const [other] = await resolve4("vercel.com");
const relay = createServer((_, res) => res.writeHead(405).end());
relay.on("connect", (req, client) => {
  const [host, port] = req.url.split(":");
  if (!/(^|\.)vercel\.(com|sh|app)$|\.vercel-storage\.com$|(^|\.)npmjs\.org$/.test(host)) return client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  const server = connect(Number(port), host === "api.vercel.com" ? other : host, () => {
    client.write("HTTP/1.1 200 OK\r\n\r\n");
    server.pipe(client).pipe(server);
  });
  server.on("error", () => client.destroy());
  client.on("error", () => server.destroy());
});
relay.listen(0, "127.0.0.1", () => {
  const proxy = `http://127.0.0.1:${relay.address().port}`;
  const child = spawn(program, args, { stdio: "inherit", env: { ...process.env, HTTPS_PROXY: proxy, https_proxy: proxy } });
  child.on("exit", (code) => process.exit(code ?? 1));
});
