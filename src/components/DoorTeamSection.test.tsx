// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DoorTeamSection from "@/components/DoorTeamSection";

const getSession = vi.fn();

vi.mock("@/utils/supabaseClient", () => ({
  supabase: {
    auth: {
      getSession: () => getSession(),
    },
  },
}));

type Member = {
  id: string;
  invited_email: string;
  user_id: string | null;
  created_at: string;
};

function jsonResponse(body: unknown, ok = true) {
  return {
    ok,
    status: ok ? 200 : 400,
    json: async () => body,
  };
}

function mockMembers(members: Member[]) {
  getSession.mockResolvedValue({ data: { session: { access_token: "token" } } });
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "DELETE") return jsonResponse({ ok: true });
    if (init?.method === "POST") return jsonResponse({ ok: true });
    return jsonResponse({ members });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("DoorTeamSection", () => {
  beforeEach(() => {
    getSession.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the empty state and a labelled email field", async () => {
    mockMembers([]);
    render(<DoorTeamSection eventId="evt-1" />);
    expect(await screen.findByText("No door staff yet")).toBeTruthy();
    expect(screen.getByText(/We don't email them/)).toBeTruthy();
    expect(screen.getByLabelText("Door staff email")).toBeTruthy();
    expect(screen.queryByText(/we've emailed|invite email/i)).toBeNull();
  });

  it("shows pending and signed-in chips from user_id", async () => {
    mockMembers([
      {
        id: "pending",
        invited_email: "waiting@example.com",
        user_id: null,
        created_at: "2026-11-05T10:00:00.000Z",
      },
      {
        id: "ready",
        invited_email: "ready@example.com",
        user_id: "user-1",
        created_at: "2026-11-01T10:00:00.000Z",
      },
    ]);
    render(<DoorTeamSection eventId="evt-1" />);
    expect(await screen.findByText("Hasn't signed in yet")).toBeTruthy();
    expect(screen.getByText("Signed in · can scan")).toBeTruthy();
    expect(screen.getAllByText(/Added \d{1,2} Nov 2026/).length).toBe(2);
  });

  it("blocks a duplicate email before posting", async () => {
    const fetchMock = mockMembers([
      {
        id: "pending",
        invited_email: "sipho@example.com",
        user_id: null,
        created_at: "2026-11-05T10:00:00.000Z",
      },
    ]);
    render(<DoorTeamSection eventId="evt-1" />);
    await screen.findByText("sipho@example.com");
    fireEvent.change(screen.getByLabelText("Door staff email"), {
      target: { value: "SIPHO@example.com" },
    });
    fireEvent.submit(screen.getByLabelText("Door staff email").closest("form")!);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "sipho@example.com is already on the door team."
    );
    expect(fetchMock.mock.calls.some((call) => call[1]?.method === "POST")).toBe(false);
  });

  it("does not delete when removal is cancelled", async () => {
    const fetchMock = mockMembers([
      {
        id: "pending",
        invited_email: "sipho@example.com",
        user_id: null,
        created_at: "2026-11-05T10:00:00.000Z",
      },
    ]);
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    render(<DoorTeamSection eventId="evt-1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Remove sipho@example.com from door team" }));
    expect(confirm).toHaveBeenCalledWith(
      "Remove sipho@example.com from the door team? They won't be able to scan this event."
    );
    await waitFor(() => {
      expect(fetchMock.mock.calls.some((call) => call[1]?.method === "DELETE")).toBe(false);
    });
  });
});
