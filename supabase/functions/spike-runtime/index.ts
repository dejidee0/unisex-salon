// PHASE 0 SPIKE. Delete after the results are recorded in docs/PLAN.md.
// Proves streaming responses and WebSockets on Supabase Edge Functions.
// Holds no secrets and touches no data.

const MAX_SECONDS = 120;

function stream(seconds: number): Response {
  const encoder = new TextEncoder();
  let timer: number | undefined;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      let n = 0;
      const tick = () => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ n, at: Date.now() })}\n\n`));
        if (n++ >= seconds) {
          clearInterval(timer);
          controller.close();
        }
      };
      timer = setInterval(tick, 1000);
      tick();
    },
    cancel() {
      clearInterval(timer);
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
  });
}

export function handler(req: Request): Response {
  const url = new URL(req.url);

  if (req.headers.get("upgrade")?.toLowerCase() === "websocket") {
    const { socket, response } = Deno.upgradeWebSocket(req);
    socket.onmessage = (e) => {
      if (typeof e.data === "string" && e.data.length <= 256) socket.send(`echo:${e.data}`);
      else socket.close(1009, "too large");
    };
    return response;
  }

  if (url.pathname.endsWith("/stream")) {
    const asked = Number(url.searchParams.get("seconds") ?? 5);
    const seconds = Number.isFinite(asked) ? Math.min(Math.max(Math.trunc(asked), 1), MAX_SECONDS) : 5;
    return stream(seconds);
  }

  return Response.json({ ok: true, spike: "runtime" });
}

if (import.meta.main) Deno.serve(handler);
