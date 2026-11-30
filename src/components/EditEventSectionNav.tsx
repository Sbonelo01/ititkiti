type EditEventSectionNavProps = {
  active: "details" | "door";
  doorCount: number;
};

function tabClass(active: boolean): string {
  const focus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary";
  return active
    ? `inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-primary-content ${focus}`
    : `inline-flex items-center gap-2 rounded-full px-4 py-2 text-base-content hover:bg-base-200 ${focus}`;
}

export default function EditEventSectionNav({ active, doorCount }: EditEventSectionNavProps) {
  return (
    <nav
      aria-label="Edit event sections"
      className="mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-base-300 bg-base-100 p-1.5 text-sm font-bold"
    >
      <a
        href="#event-details"
        aria-current={active === "details" ? "true" : undefined}
        className={tabClass(active === "details")}
      >
        Event details
      </a>
      <a
        href="#door-team"
        aria-current={active === "door" ? "true" : undefined}
        className={tabClass(active === "door")}
      >
        Door team
        <span
          className={
            active === "door"
              ? "grid h-5 min-w-5 place-items-center rounded-full bg-base-100 px-1.5 text-xs text-primary"
              : "grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-xs text-primary-content"
          }
        >
          {doorCount}
        </span>
      </a>
    </nav>
  );
}
