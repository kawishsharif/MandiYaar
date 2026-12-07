/** Roles come from the SERVER only (guide 1.1). The UI never lets a user pick one. */
export type Role = "client" | "mandi" | "driver" | "admin";
export type AccountStatus = "active" | "pending" | "rejected" | "blocked" | "locked";
export interface Session { token: string; role: Role; phone: string; language?: "en" | "ur" }
export type LoginError = "wrongPin" | "locked" | "pending" | "rejected" | "blocked" | "network" | "server";
export type LoginResult = { ok: true; session: Session } | { ok: false; error: LoginError };

export interface AuthApi {
  login(phone: string, pin: string): Promise<LoginResult>;
  /** Re-checks token + role with the server on app start. */
  me(token: string): Promise<Session | null>;
}
export const roleHome: Record<Role, string> = { client: "C6 Home", mandi: "M1 Buy list", driver: "D1 Today's run", admin: "A2 Dashboard" };
