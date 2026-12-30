// The signed-in person, as every read and write sees them. No Next imports, so
// scripts and tests can use it too.
import type { WeightUnit } from "./training";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  /** Their Google photo. */
  image: string | null;
  /** IANA name; decides where this person's days start and end. */
  timeZone: string;
  weightUnit: WeightUnit;
  /** Notifications that come by themselves, on all their phones. */
  alerts: Alerts;
};

/** The name others may see. Without one the app shows the email, which stays private. */
export function publicName(user: Pick<AppUser, "name" | "email">): string | null {
  return user.name === user.email ? null : user.name;
}

export type Alerts = { bills: boolean; streak: boolean };

/** The account that owns the data from before there were accounts. */
export function ownerEmail(): string {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("OWNER_EMAIL is not set");
  return email;
}

/** ALLOWED_EMAILS, comma separated. Empty means any Google account may join. */
export function allowedEmails(): string[] {
  return (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  const list = allowedEmails();
  return list.length === 0 || (!!email && list.includes(email.toLowerCase()));
}
