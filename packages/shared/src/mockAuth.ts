import type { AuthApi, Role, Session } from "./auth";
/**
 * DEV-ONLY stand-in for the backend. Swap for the real API client; same AuthApi contract.
 * Demo numbers (PIN 1234): 0300 0000001 client, ...02 mandi, ...03 driver, ...04 admin,
 * ...05 pending, ...06 rejected, ...07 blocked. Wrong PIN x5 locks the account.
 */
const users: Record<string, { role: Role; status?: "pending" | "rejected" | "blocked" }> = {
  "03000000001": { role: "client" }, "03000000002": { role: "mandi" }, "03000000003": { role: "driver" }, "03000000004": { role: "admin" },
  "03000000005": { role: "client", status: "pending" }, "03000000006": { role: "client", status: "rejected" }, "03000000007": { role: "client", status: "blocked" },
};
const tries: Record<string, number> = {};
export const mockAuth: AuthApi = {
  async login(phone, pin) {
    await new Promise((r) => setTimeout(r, 400));
    const u = users[phone];
    if (!u) return { ok: false, error: "wrongPin" };
    if (u.status) return { ok: false, error: u.status };
    if ((tries[phone] ?? 0) >= 5) return { ok: false, error: "locked" };
    if (pin !== "1234") { tries[phone] = (tries[phone] ?? 0) + 1; return { ok: false, error: tries[phone] >= 5 ? "locked" : "wrongPin" }; }
    tries[phone] = 0;
    return { ok: true, session: { token: `mock.${u.role}.${phone}`, role: u.role, phone } };
  },
  async me(token): Promise<Session | null> {
    const [, role, phone] = token.split(".");
    return role && phone ? { token, role: role as Role, phone } : null;
  },
};
