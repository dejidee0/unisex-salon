// Makes the demo owner's sign-in on the DEVELOPMENT project. Email and password are in .env (ADMIN_DEMO_*).
import { admin, env_ } from "../tests/lib.mjs";
const email = env_.ADMIN_DEMO_EMAIL;
const made = await admin("/auth/v1/admin/users", { method: "POST", body: { email, password: env_.ADMIN_DEMO_PASSWORD, email_confirm: true } });
const id = made.data?.id ?? (await admin("/auth/v1/admin/users?per_page=200")).data.users.find((u) => u.email === email)?.id;
const row = await admin("/rest/v1/team_members?on_conflict=user_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: { user_id: id, name: "Demo owner", role: "owner" } });
console.log(row.status < 300 ? "demo owner ready" : `failed: ${row.status} ${JSON.stringify(row.data)}`);
