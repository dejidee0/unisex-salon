// The production release check. Fails while any demo record could be met by the public.
//   node scripts/demo-check.mjs          reads SUPABASE_URL and SUPABASE_SECRET_KEY from .env, never prints them
import { admin } from "../tests/lib.mjs";
const { status, data } = await admin("/rest/v1/rpc/demo_records", { method: "POST", body: {} });
if (status !== 200) throw new Error(`could not check: ${status}`);
for (const r of data) console.log(`demo ${r.what}: ${r.how_many}`);
console.log(data.length ? "NOT READY: replace or remove the demo records above." : "ready: no demo records");
process.exitCode = data.length ? 1 : 0;
