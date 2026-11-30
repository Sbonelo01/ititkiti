export const SCAN_DENIED_TITLE = "This email isn't on the door team";
export const SCAN_DENIED_SWITCH_LABEL = "Use a different email";
export const SCAN_DENIED_HOME_LABEL = "Back to tikiti.fun";
export const SCAN_DENIED_HOME_HREF = "https://tikiti.fun";
export const SCAN_FRAME_HINT = "Point the camera at the ticket QR";
export const SCAN_NEXT_LABEL = "Scan next ticket";

export function scanDeniedBody(hasEvent: boolean): string {
  if (hasEvent) {
    return "Ask the organiser to add this exact email under Door team for this event, or sign in with the email they added. Google or password both work once the email matches.";
  }
  return "This email isn't on any event's door team yet. Ask the organiser to add it under Door team, or sign in with the email they added. Google or password both work once the email matches.";
}

export function scanDeniedSignedInAs(email: string): string {
  return `Signed in as ${email}`;
}
