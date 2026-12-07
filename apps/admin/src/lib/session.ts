"use client";
import { useEffect, useState } from "react";
import { admin, type StaffSession } from "@mandiyaar/shared";
/** Staff session; role is re-checked with the server on load. */
export function useStaff() {
  const [s, setS] = useState<StaffSession | null | undefined>(undefined);
  useEffect(() => { let t: string | null = null; try { t = localStorage.getItem("staff"); } catch {} if (!t) return setS(null); admin.me(t).then(setS); }, []);
  return s;
}
export const signOut = () => { try { localStorage.removeItem("staff"); } catch {} };
