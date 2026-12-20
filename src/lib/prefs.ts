// Display preferences (Q12 placeholder: a cookie rather than a settings
// table). Only kg/lb for now; weights are always stored in kg. Server-only.
import "server-only";
import { cookies } from "next/headers";
import type { WeightUnit } from "./training";

export const UNIT_COOKIE = "op_unit";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function getWeightUnit(): Promise<WeightUnit> {
  return (await cookies()).get(UNIT_COOKIE)?.value === "lb" ? "lb" : "kg";
}

export async function setWeightUnitCookie(unit: WeightUnit): Promise<void> {
  (await cookies()).set(UNIT_COOKIE, unit, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
  });
}
