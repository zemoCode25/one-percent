import type { Metadata } from "next";
import { Avatar } from "@/components/avatar";
import { Screen } from "@/components/screen";
import { requireAuth } from "@/lib/session";
import { REMINDERS_AVAILABLE } from "@/lib/reminders";
import { getTrainingSetup } from "@/lib/training-reads";
import { Notifications } from "./notifications";
import { Preferences } from "./preferences";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Profile" };

// Profile (DESIGN.md §17), opened from the photo on Today: who is signed in,
// their goals, weight unit and theme, notifications, and sign out.
export default async function ProfilePage() {
  const user = await requireAuth();
  const { goals } = await getTrainingSetup(user);

  return (
    <Screen title="Profile" back={{ href: "/", label: "Today" }}>
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={user.name} image={user.image} className="size-[72px] text-[28px]" />
        <div className="min-w-0">
          <p className="truncate text-[20px] font-bold tracking-[-0.02em]">{user.name}</p>
          <p className="truncate text-[14px] font-medium text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <Preferences unit={user.weightUnit} goals={goals} />
      {REMINDERS_AVAILABLE && <Notifications userId={user.id} alerts={user.alerts} />}
      <SignOutButton />
    </Screen>
  );
}
