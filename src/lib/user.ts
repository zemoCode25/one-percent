// The signed-in person, as every read and write sees them. No Next imports, so
// scripts and tests can use it too.
import type { WeightUnit } from "./training";

export type AppUser = {
  id: string;
  /** IANA name; decides where this person's days start and end. */
  timeZone: string;
  weightUnit: WeightUnit;
};

/** The account that owns the data from before there were accounts. */
export function ownerEmail(): string {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("OWNER_EMAIL is not set");
  return email;
}
