import { describe, expect, test } from "bun:test";
import { createMockHandler } from "./mock-melon";
import { connectRequests, connectedApps, disciplines, messages, pilot } from "./scenarios";
import enrollment from "../contracts/v1/enrollment.json";

function request(path: string, method: "GET" | "POST" | "DELETE" = "GET", body?: unknown) {
  const headers = {
    authorization: "Bearer synthetic-access-0",
    "content-type": "application/json",
  };
  if (method !== "POST") return new Request(`http://localhost${path}`, { method, headers });
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("hermetic scenario server", () => {
  test("synthetic login and complete initial sync need no upstream", async () => {
    const handle = createMockHandler();
    const login = await handle(request("/api/auth/login", "POST", pilot.account));
    expect(await login.json()).toMatchObject({ ok: true, data: pilot.login });
    for (const [path, expected] of [
      ["/api/sync/profile", pilot.profile],
      ["/api/sync/onboarding-status", pilot.onboarding],
      [`/api/sync/semesters/${pilot.semester.semester.id}`, pilot.semester],
      ["/api/sync/messages", pilot.messages],
      ["/api/sync/events", pilot.events],
      ["/api/me/credentials", { credentials: pilot.account }],
    ] as const) {
      expect(await (await handle(request(path))).json()).toEqual({
        ok: true,
        message: null,
        data: expected,
      });
    }
    expect((await handle(request("/api/not-in-the-contract"))).status).toBe(501);
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: {
        mode: "hermetic",
        unexpectedRequests: ["GET /api/not-in-the-contract"],
      },
    });
  });

  test("rejects real-looking login credentials and unauthenticated data reads", async () => {
    const handle = createMockHandler();
    expect(
      (await handle(request("/api/auth/login", "POST", { username: "someone", password: "wrong" })))
        .status,
    ).toBe(400);
    expect((await handle(new Request("http://localhost/api/sync/profile"))).status).toBe(401);
  });

  test("reset restores every mutable switch and fixture dates", async () => {
    const handle = createMockHandler();
    const before = await (await handle(request("/debug/state"))).json();
    const window = await (await handle(request("/api/enrollment/window"))).json();
    for (const path of [
      "/debug/credentials/invalid",
      "/debug/reauth-mode/reject",
      "/debug/campus-phase/live",
      "/debug/refresh-mode/reject",
      "/debug/session/expire",
    ]) {
      expect((await handle(request(path, "POST"))).ok).toBe(true);
    }
    await handle(request("/debug/reset", "POST"));
    expect(await (await handle(request("/debug/state"))).json()).toEqual(before);
    expect(await (await handle(request("/api/enrollment/window"))).json()).toEqual(window);
    expect(await (await createMockHandler()(request("/api/enrollment/window"))).json()).toEqual(
      window,
    );
  });

  test("separate handlers never inherit state", async () => {
    const first = createMockHandler();
    const second = createMockHandler();
    await first(request("/debug/scenario/home.offline-with-cache", "POST"));
    expect((await first(request("/api/sync/profile"))).status).toBe(503);
    expect((await second(request("/api/sync/profile"))).status).toBe(200);
    expect((await second(request("/debug/scenario/typo", "POST"))).status).toBe(400);
  });

  test("expiration applies to credential status too and rotation recovers", async () => {
    const handle = createMockHandler();
    await handle(request("/debug/session/expire", "POST"));
    expect((await handle(request("/api/me/status"))).status).toBe(401);
    expect((await handle(request("/api/sync/profile"))).status).toBe(401);
    const refreshed = await handle(
      request("/api/auth/token/refresh", "POST", {
        accessToken: pilot.login.accessToken,
        refreshToken: pilot.login.refreshToken,
      }),
    );
    expect(await refreshed.json()).toMatchObject({
      data: {
        accessToken: "synthetic-access-1",
        refreshToken: "synthetic-refresh-1",
      },
    });
    expect((await handle(request("/api/me/status"))).status).toBe(200);
  });

  test("rejects spent refresh tokens and exposes terminal session failure", async () => {
    const handle = createMockHandler();
    const refresh = () =>
      handle(
        request("/api/auth/token/refresh", "POST", {
          accessToken: pilot.login.accessToken,
          refreshToken: pilot.login.refreshToken,
        }),
      );
    expect((await refresh()).status).toBe(200);
    expect((await refresh()).status).toBe(400);
    await handle(request("/debug/scenario/auth.session-expired", "POST"));
    expect((await refresh()).status).toBe(400);
  });

  test("a companion session takes the caller's live refresh token", async () => {
    const handle = createMockHandler();
    const mint = (refreshToken: string) =>
      handle(request("/api/auth/companion-session", "POST", { refreshToken, machineId: "watch" }));
    expect((await mint("synthetic-refresh-stale")).status).toBe(403);
    const minted = await mint(pilot.login.refreshToken);
    expect(await minted.json()).toMatchObject({
      data: {
        accessToken: "synthetic-access-companion",
        refreshToken: "synthetic-refresh-companion",
        user: pilot.login.user,
      },
    });
  });

  test("a message announced by a push appears only after the scenario switch", async () => {
    const handle = createMockHandler();
    const inbox = async () => (await (await handle(request("/api/sync/messages"))).json()).data;
    expect(await inbox()).toEqual(pilot.messages);
    await handle(request("/debug/scenario/notification.message-after-refresh", "POST"));
    expect(await inbox()).toEqual(messages.page);
    const ack = await handle(request("/api/sync/messages/read", "POST", { ids: ["a", "b"] }));
    expect(await ack.json()).toEqual({ ok: true, message: null, data: { updated: 2 } });
    await handle(request("/debug/scenario/notification.message-missing", "POST"));
    expect(await inbox()).toEqual(pilot.messages);
  });

  test("disciplines journeys add a past semester only while selected", async () => {
    const handle = createMockHandler();
    const json = async (path: string) => (await (await handle(request(path))).json()).data;
    const current = `/api/sync/semesters/${pilot.semester.semester.id}`;
    const past = `/api/sync/semesters/${disciplines.past.semester.id}`;
    expect((await handle(request(past))).status).toBe(501);
    await handle(request("/debug/scenario/disciplines.history", "POST"));
    expect(
      (await json("/api/sync/semesters")).semesters.map(({ id }: { id: string }) => id),
    ).toEqual([pilot.semester.semester.id, disciplines.past.semester.id]);
    expect(await json(current)).toEqual(disciplines.current);
    expect(await json(past)).toEqual(disciplines.past);
    await handle(request("/debug/scenario/disciplines.download-retry", "POST"));
    expect(await json(current)).toEqual(disciplines.current);
    expect((await handle(request(past))).status).toBe(503);
    await handle(request("/debug/scenario/home.populated", "POST"));
    expect(await json(current)).toEqual(pilot.semester);
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: { unexpectedRequests: [`GET ${past}`] },
    });
  });

  test("a disconnected assistant leaves the list until reset, and an unknown one is not found", async () => {
    const handle = createMockHandler();
    const [claude, chatGpt, google] = connectedApps.list.apps;
    const listed = async () => (await (await handle(request("/api/connected-apps"))).json()).data;
    const disconnect = (id: string) => handle(request(`/api/connected-apps/${id}`, "DELETE"));
    expect(await listed()).toEqual(connectedApps.list);

    const removed = await disconnect(chatGpt.id);
    expect(removed.status).toBe(200);
    expect(await removed.json()).toMatchObject({ ok: true });
    expect(await listed()).toEqual({ apps: [claude, google] });
    expect((await disconnect(chatGpt.id)).status).toBe(404);
    expect((await disconnect("00000000-0000-4000-8000-000000000404")).status).toBe(404);
    expect(await listed()).toEqual({ apps: [claude, google] });
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: { connectedApps: [claude.id, google.id], unexpectedRequests: [] },
    });

    await handle(request("/debug/scenario/assistants.connected", "POST"));
    expect(await listed()).toEqual(connectedApps.list);
  });

  test("the empty assistants variant lists nothing and has nothing to disconnect", async () => {
    const handle = createMockHandler();
    const [claude] = connectedApps.list.apps;
    await handle(request("/debug/scenario/assistants.empty", "POST"));
    expect(await (await handle(request("/api/connected-apps"))).json()).toEqual({
      ok: true,
      message: null,
      data: { apps: [] },
    });
    expect((await handle(request(`/api/connected-apps/${claude.id}`, "DELETE"))).status).toBe(404);
    await handle(request("/debug/scenario/assistants.connected", "POST"));
    expect((await handle(request(`/api/connected-apps/${claude.id}`, "DELETE"))).status).toBe(200);
  });

  test("a claimed connect request approves once and adds that assistant to the list", async () => {
    const handle = createMockHandler();
    const { claimBody, claim, approveBody } = connectRequests;
    await handle(request("/debug/scenario/assistants.connect", "POST"));
    const listed = async () =>
      (await (await handle(request("/api/connected-apps"))).json()).data.apps;
    expect(await listed()).toEqual([]);

    expect(
      (await handle(request("/api/connect-requests/claim", "POST", { code: "wrong" }))).status,
    ).toBe(404);
    const claimed = await handle(request("/api/connect-requests/claim", "POST", claimBody));
    expect(await claimed.json()).toEqual({ ok: true, message: null, data: claim });
    const approve = (body: unknown, id = claim.id) =>
      handle(request(`/api/connect-requests/${id}/approve`, "POST", body));
    expect((await approve({ scopes: ["personal:write"] })).status).toBe(400);
    expect((await approve({ scopes: ["student:read", "grades:write"] })).status).toBe(400);
    expect((await approve(approveBody, "00000000-0000-4000-8000-000000000404")).status).toBe(404);
    expect((await approve(approveBody)).status).toBe(200);

    expect(await listed()).toMatchObject([
      { name: claim.client.name, lastRefreshedAt: null, scopes: approveBody.scopes },
    ]);
    expect((await approve(approveBody)).status).toBe(404);
    expect((await handle(request("/api/connect-requests/claim", "POST", claimBody))).status).toBe(
      404,
    );
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: {
        connectRequest: { answer: "approved", scopes: approveBody.scopes },
        unexpectedRequests: [],
      },
    });

    await handle(request("/debug/scenario/assistants.connect", "POST"));
    expect(await listed()).toEqual([]);
    expect((await handle(request("/api/connect-requests/claim", "POST", claimBody))).status).toBe(
      200,
    );
  });

  test("a denied connect request adds nothing and can't be answered again", async () => {
    const handle = createMockHandler();
    const { claimBody, claim, approveBody } = connectRequests;
    await handle(request("/debug/scenario/assistants.connect", "POST"));
    await handle(request("/api/connect-requests/claim", "POST", claimBody));

    expect((await handle(request(`/api/connect-requests/${claim.id}/deny`, "POST"))).status).toBe(
      200,
    );
    expect(
      (await handle(request(`/api/connect-requests/${claim.id}/approve`, "POST", approveBody)))
        .status,
    ).toBe(404);
    expect((await (await handle(request("/api/connected-apps"))).json()).data.apps).toEqual([]);
    expect(
      (await handle(new Request("http://localhost/api/connect-requests/claim", { method: "POST" })))
        .status,
    ).toBe(401);
  });

  test("connected assistants need a session and follow the simulated outage", async () => {
    const handle = createMockHandler();
    const [claude] = connectedApps.list.apps;
    expect((await handle(new Request("http://localhost/api/connected-apps"))).status).toBe(401);
    expect((await handle(request("/api/connected-apps", "POST"))).status).toBe(501);
    expect(
      (await handle(request(`/api/connected-apps/${claude.id}/scopes`, "DELETE"))).status,
    ).toBe(501);
    await handle(request("/debug/scenario/home.offline-with-cache", "POST"));
    expect((await handle(request("/api/connected-apps"))).status).toBe(503);
    expect((await handle(request(`/api/connected-apps/${claude.id}`, "DELETE"))).status).toBe(503);
    await handle(request("/debug/scenario/home.populated", "POST"));
    expect(
      (await (await handle(request("/api/connected-apps"))).json()).data.apps.map(
        ({ id }: { id: string }) => id,
      ),
    ).toContain(claude.id);
  });

  test("malformed clock fails before serving", () => {
    expect(() => createMockHandler({ now: "not-a-date" })).toThrow("Invalid mock clock");
    expect(() => createMockHandler({ now: "2026-10-02T10:00:00" })).toThrow("Invalid mock clock");
  });

  test("unknown routes cannot hide behind outage injection or scenario switching", async () => {
    const handle = createMockHandler();
    await handle(request("/debug/scenario/home.offline-with-cache", "POST"));
    expect((await handle(request("/api/unknown"))).status).toBe(501);
    await handle(request("/debug/scenario/home.populated", "POST"));
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: {
        unexpectedRequests: ["GET /api/unknown"],
      },
    });
  });

  test("a rejected spent token cannot invalidate the next valid refresh", async () => {
    const handle = createMockHandler();
    const refresh = (version: number) =>
      handle(
        request("/api/auth/token/refresh", "POST", {
          accessToken: `synthetic-access-${version}`,
          refreshToken: `synthetic-refresh-${version}`,
        }),
      );
    expect((await refresh(0)).status).toBe(200);
    expect((await refresh(0)).status).toBe(400);
    expect((await refresh(1)).status).toBe(200);
  });
});

describe("synthetic enrollment", () => {
  test("serves the provider example without accessing a real account", async () => {
    const handle = createMockHandler();
    expect(await (await handle(request("/api/enrollment/window"))).json()).toMatchObject({
      data: enrollment.window,
    });
    expect(await (await handle(request("/api/enrollment/offers"))).json()).toMatchObject({
      data: enrollment.offers,
    });
  });

  test("failed submission preserves the saved proposal and retry replaces the complete set", async () => {
    const handle = createMockHandler();
    await handle(request("/debug/scenario/enrollment.submit-retry", "POST"));
    const submit = () => handle(request("/api/enrollment/submit", "POST", enrollment.submission));
    expect((await submit()).status).toBe(503);
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: {
        submitted: null,
        submissionAttempts: [enrollment.submission.selections],
      },
    });
    const before = await (await handle(request("/api/enrollment/offers"))).json();
    expect(before.data.disciplines[0].sections[0].selected).toBe(true);
    expect(before.data.disciplines[2].sections[0].selected).toBe(false);
    expect((await submit()).status).toBe(200);
    const after = await (await handle(request("/api/enrollment/offers"))).json();
    expect(after.data.disciplines[0].sections[0].selected).toBe(false);
    expect(after.data.disciplines[2].sections[0].selected).toBe(true);
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: {
        submitted: enrollment.submission.selections,
        submissionAttempts: [enrollment.submission.selections, enrollment.submission.selections],
      },
    });
    expect(await (await handle(request("/api/enrollment/window"))).json()).toMatchObject({
      data: { window: { state: "CLOSED" } },
    });
    await handle(request("/debug/reset", "POST"));
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: { submitted: null, submissionAttempts: [] },
    });
    expect(await (await handle(request("/api/enrollment/offers"))).json()).toMatchObject({
      data: enrollment.offers,
    });
  });

  test("malformed or unknown sections cannot mutate the proposal", async () => {
    const handle = createMockHandler();
    for (const body of [
      null,
      {},
      { selections: [] },
      { selections: [{ sectionId: 2011, allowsOther: "true", waitlist: false }] },
    ]) {
      expect((await handle(request("/api/enrollment/submit", "POST", body))).status).toBe(400);
    }
    expect(
      (
        await handle(
          request("/api/enrollment/submit", "POST", {
            selections: [{ sectionId: 9999, allowsOther: false, waitlist: false }],
          }),
        )
      ).status,
    ).toBe(422);
    expect(await (await handle(request("/debug/state"))).json()).toMatchObject({
      data: { submitted: null, submissionAttempts: [] },
    });
  });

  test("failure fixtures are deterministic variations rather than different people", async () => {
    const handle = createMockHandler();
    for (const [id, field, value] of [
      ["enrollment.under-minimum", "minHours", 120],
      ["enrollment.over-maximum", "maxHours", 30],
      ["enrollment.deadline-expired", "endDate", "2026-10-02T12:59:59.000Z"],
    ] as const) {
      await handle(request(`/debug/scenario/${id}`, "POST"));
      const result = await (await handle(request("/api/enrollment/window"))).json();
      expect(result.data.window[field]).toBe(value);
      expect(result.data.window.state).toBe("OPEN");
    }
    await handle(request("/debug/scenario/enrollment.schedule-conflict", "POST"));
    const result = await (await handle(request("/api/enrollment/offers"))).json();
    expect(result.data.disciplines[0].sections[0].selected).toBe(true);
    expect(result.data.disciplines[1].sections[0].selected).toBe(true);
  });
});
