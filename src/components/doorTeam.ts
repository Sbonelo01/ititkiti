export const DOOR_TEAM_SIGNED_OUT =
  "You're signed out. Sign in again to manage your door team.";

export type DoorTeamStatus =
  | { signedIn: false; label: "Hasn't signed in yet" }
  | { signedIn: true; label: "Signed in · can scan" };

export function doorTeamStatus(userId: string | null): DoorTeamStatus {
  if (userId) {
    return { signedIn: true, label: "Signed in · can scan" };
  }
  return { signedIn: false, label: "Hasn't signed in yet" };
}

export function normalizeDoorEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isDuplicateDoorEmail(
  email: string,
  members: { invited_email: string }[]
): boolean {
  const normalized = normalizeDoorEmail(email);
  if (!normalized) return false;
  return members.some((member) => normalizeDoorEmail(member.invited_email) === normalized);
}

export function formatDoorTeamAddedOn(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function doorTeamRemoveConfirm(email: string): string {
  return `Remove ${email} from the door team? They won't be able to scan this event.`;
}

export function doorTeamDuplicateMessage(email: string): string {
  return `${normalizeDoorEmail(email)} is already on the door team.`;
}
