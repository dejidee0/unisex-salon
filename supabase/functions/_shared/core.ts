// Shared by every function. The secret key stays inside Supabase and is never logged.
export const isProduction = Deno.env.get("APP_ENV") !== "development"; // Anything unclear counts as production.

const base = Deno.env.get("SUPABASE_URL")!;
const secret: string = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ?? "";

/** Calls a locked-down database function. */
export async function rpc<T = unknown>(name: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${base}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: secret, "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    const code = (await res.json().catch(() => ({})))?.code;
    throw new Error(`database ${name}: ${res.status} ${code ?? ""}`); // No row data in logs.
  }
  return res.status === 204 ? (undefined as T) : await res.json();
}

// No cookies are used anywhere, so there is no session for another site to borrow.
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type, apikey",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-max-age": "86400",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });

export function serve(name: string, handle: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return json({ error: "method" }, 405);
    if (Number(req.headers.get("content-length") ?? 0) > 100_000) return json({ error: "too_large" }, 413);
    try {
      return await handle(req);
    } catch (e) {
      console.error(name, e instanceof Error ? e.message : "unknown error");
      return json({ error: "server" }, 500);
    }
  });
}

export const callerIp = (req: Request) =>
  req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
export async function hmac512(key: string, body: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body)));
}
/** Compares in constant time, so a forger learns nothing from how long it takes. */
export function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
