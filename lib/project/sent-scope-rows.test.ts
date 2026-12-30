import assert from "node:assert/strict";
import test from "node:test";
import { SHARE_LINK_PLACEHOLDER_EMAIL } from "@/lib/contractor/project-share";
import { buildSentScopeRows } from "./sent-scope-rows";
import type {
  ContractorInvitationWithReview,
  ScopeSuggestionWithMeta,
} from "@/types";

const now = new Date("2026-09-30T15:00:00.000Z");

function invitation(
  overrides: Partial<ContractorInvitationWithReview>
): ContractorInvitationWithReview {
  return {
    id: "inv-1",
    project_id: "proj-1",
    invited_by: "user-1",
    contractor_name: "Contractor",
    contractor_email: SHARE_LINK_PLACEHOLDER_EMAIL,
    contractor_company: null,
    invitation_token: "token",
    status: "pending",
    accepted_at: null,
    first_accessed_at: null,
    last_accessed_at: null,
    expires_at: "2026-12-31T00:00:00.000Z",
    created_at: "2026-09-27T16:00:00.000Z",
    updated_at: "2026-09-27T16:00:00.000Z",
    ...overrides,
  };
}

test("unnamed opened share becomes a Sent scope share-again row", () => {
  const rows = buildSentScopeRows(
    [
      invitation({
        first_accessed_at: "2026-09-29T18:00:00.000Z",
      }),
    ],
    [],
    now
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "sent");
  assert.equal(rows[0].title, "Sent scope");
  assert.equal(rows[0].action, "share");
  assert.match(rows[0].meta, /Sent Sunday 9\/27/);
  assert.match(rows[0].meta, /Opened yesterday 9\/29/);
});

test("pending suggestion becomes a question row with Review", () => {
  const suggestion = {
    id: "sug-1",
    project_id: "proj-1",
    invitation_id: "inv-kurt",
    target_scope_item_id: null,
    suggestion_type: "note",
    category: "other",
    suggested_text: null,
    contractor_note: "Can we keep the existing window?",
    status: "pending",
    homeowner_rejection_reason: null,
    resolved_at: null,
    resolved_by: null,
    created_at: "2026-09-28T12:00:00.000Z",
    updated_at: "2026-09-28T12:00:00.000Z",
    contractor_name: "Kurt Blaiser",
  } as ScopeSuggestionWithMeta;

  const rows = buildSentScopeRows(
    [
      invitation({
        id: "inv-kurt",
        contractor_name: "Kurt Blaiser",
        contractor_email: "kurt@example.com",
        first_accessed_at: "2026-09-29T18:00:00.000Z",
      }),
    ],
    [suggestion],
    now
  );

  assert.equal(rows[0].kind, "question");
  assert.equal(rows[0].title, "Kurt Blaiser has a question");
  assert.equal(rows[0].action, "review");
  assert.equal(rows[0].pendingSuggestions.length, 1);
});

function juanSubmitted() {
  return invitation({
    id: "inv-juan",
    contractor_name: "Juan Mejia",
    contractor_email: "juan@example.com",
    status: "submitted",
    first_accessed_at: "2026-09-28T12:00:00.000Z",
    review: {
      id: "rev-1",
      project_id: "proj-1",
      invitation_id: "inv-juan",
      notes: "Bid attached",
      status: "submitted",
      submitted_at: "2026-09-29T20:00:00.000Z",
      scope_snapshot: null,
      created_at: "2026-09-27T16:00:00.000Z",
      updated_at: "2026-09-29T20:00:00.000Z",
    },
  });
}

test("sent, submitted and accepted are separate rows, newest first", () => {
  const rows = buildSentScopeRows([juanSubmitted()], [], now, {
    invitationId: "inv-juan",
    acceptedAt: "2026-09-30T14:00:00.000Z",
  });

  assert.deepEqual(
    rows.map((row) => [row.kind, row.title, row.meta, row.action]),
    [
      [
        "accepted",
        "You accepted Juan Mejia\u2019s estimate",
        "Accepted today 9/30",
        "review",
      ],
      [
        "submitted",
        "Juan Mejia submitted an estimate",
        "Submitted yesterday 9/29",
        "review",
      ],
      [
        "sent",
        "Sent scope to Juan Mejia",
        "Sent Sunday 9/27 · Opened Monday 9/28",
        "share",
      ],
    ]
  );
  assert.equal(new Set(rows.map((row) => row.id)).size, 3);
});

test("an estimate that is not accepted has no accepted row", () => {
  const rows = buildSentScopeRows([juanSubmitted()], [], now);
  assert.deepEqual(
    rows.map((row) => row.kind),
    ["submitted", "sent"]
  );
});

test("link visits after the original send was claimed do not claim a new send", () => {
  const visit = (id: string, at: string) =>
    invitation({ id, created_at: at, first_accessed_at: at });
  const rows = buildSentScopeRows(
    [
      juanSubmitted(),
      visit("v1", "2026-09-28T09:00:00.000Z"),
      visit("v2", "2026-09-29T09:00:00.000Z"),
    ],
    [],
    now
  );

  assert.deepEqual(
    rows.map((row) => row.kind),
    ["submitted", "opened", "sent"]
  );
  assert.equal(rows[1].title, "Shared link opened");
  assert.equal(rows[1].meta, "Opened 2 times, last yesterday 9/29");
});

test("an unopened share link stays off the list, an unopened emailed link does not", () => {
  const rows = buildSentScopeRows(
    [
      invitation({ id: "unopened-share" }),
      invitation({
        id: "unopened-named",
        contractor_name: "Juan Mejia",
        contractor_email: "juan@example.com",
      }),
      invitation({
        id: "opened-share",
        first_accessed_at: "2026-09-29T18:00:00.000Z",
      }),
      invitation({
        id: "opened-by-last-access",
        contractor_name: "Juan Mejia",
        contractor_email: "juan@example.com",
        created_at: "2026-09-29T16:00:00.000Z",
        last_accessed_at: "2026-09-30T12:00:00.000Z",
      }),
    ],
    [],
    now
  );

  assert.deepEqual(
    rows.map((row) => row.id),
    ["opened-by-last-access:sent", "unopened-named:sent", "shared-link-opens"]
  );
  assert.equal(rows[0].title, "Sent scope to Juan Mejia");
  assert.match(rows[0].meta, /Opened today 9\/30/);
  assert.equal(rows[1].meta, "Sent Sunday 9/27 · Not opened yet");
  assert.equal(rows[2].title, "Sent scope");
  assert.match(rows[2].meta, /Opened yesterday 9\/29/);
});

test("an emailed contractor without a name is listed by email, opened or not", () => {
  const emailed = (overrides: Partial<ContractorInvitationWithReview>) =>
    buildSentScopeRows(
      [invitation({ contractor_email: "sam@example.com", ...overrides })],
      [],
      now
    ).map((row) => [row.title, row.meta, row.action]);

  assert.deepEqual(emailed({}), [
    ["Sent scope to sam@example.com", "Sent Sunday 9/27 · Not opened yet", "share"],
  ]);
  assert.deepEqual(emailed({ first_accessed_at: "2026-09-29T18:00:00.000Z" }), [
    [
      "Sent scope to sam@example.com",
      "Sent Sunday 9/27 · Opened yesterday 9/29",
      "share",
    ],
  ]);
  assert.deepEqual(emailed({ status: "expired" }), [
    [
      "Sent scope to sam@example.com",
      "Sent Sunday 9/27 · Expired before it was opened",
      "share",
    ],
  ]);
  assert.deepEqual(emailed({ status: "revoked" }), []);
});

test("revoked invitations are omitted", () => {
  const rows = buildSentScopeRows(
    [invitation({ status: "revoked" })],
    [],
    now
  );
  assert.equal(rows.length, 0);
});

test("several anonymous opens of the shared link become one row", () => {
  const rows = buildSentScopeRows(
    [
      invitation({
        id: "a",
        created_at: "2026-09-27T16:00:00.000Z",
        first_accessed_at: "2026-09-27T17:00:00.000Z",
      }),
      invitation({
        id: "b",
        created_at: "2026-09-28T16:00:00.000Z",
        first_accessed_at: "2026-09-28T17:00:00.000Z",
      }),
      invitation({
        id: "c",
        created_at: "2026-09-30T12:00:00.000Z",
        first_accessed_at: "2026-09-30T13:00:00.000Z",
      }),
      invitation({
        id: "named",
        contractor_name: "Juan Mejia",
        contractor_email: "juan@example.com",
        contractor_user_id: "user-juan",
        created_at: "2026-09-26T16:00:00.000Z",
        first_accessed_at: "2026-09-26T17:00:00.000Z",
      }),
    ],
    [],
    now
  );

  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, "shared-link-opens");
  assert.equal(rows[0].title, "Sent scope");
  assert.equal(rows[0].action, "share");
  assert.match(rows[0].meta, /Opened 3 times, last today 9\/30$/);
  assert.equal(rows[1].title, "Sent scope to Juan Mejia");
});

test("an anonymous visitor who asked a question keeps their own row", () => {
  const rows = buildSentScopeRows(
    [
      invitation({ id: "a", first_accessed_at: "2026-09-27T17:00:00.000Z" }),
      invitation({ id: "b", first_accessed_at: "2026-09-28T17:00:00.000Z" }),
    ],
    [
      {
        id: "s1",
        invitation_id: "b",
        status: "pending",
      } as ScopeSuggestionWithMeta,
    ],
    now
  );

  assert.equal(rows.length, 2);
  assert.ok(rows.some((row) => row.kind === "question"));
});

test("a proposed change and its answer are separate rows", () => {
  const price = (amount: number) => [
    { scope_item_id: null, description: "section:x", labor_cost: amount, material_cost: amount },
  ];
  const change = {
    id: "c1",
    project_id: "proj-1",
    estimate_id: "e1",
    invitation_id: "inv-juan",
    status: "approved" as const,
    reason: "Water damage",
    line_items: price(20500),
    previous_line_items: price(18000),
    payment_plan: null,
    previous_payment_plan: null,
    homeowner_note: null,
    created_at: "2026-09-30T14:10:00.000Z",
    updated_at: "2026-09-30T14:10:00.000Z",
    decided_at: "2026-09-30T14:20:00.000Z",
  };
  const accepted = {
    invitationId: "inv-juan",
    acceptedAt: "2026-09-30T14:00:00.000Z",
  };
  const rows = buildSentScopeRows([juanSubmitted()], [], now, accepted, [change]);
  assert.deepEqual(
    rows.slice(0, 2).map((row) => [row.title, row.meta, row.action]),
    [
      [
        "You approved Juan Mejia\u2019s change",
        "Approved today 9/30 · Total is $20,500",
        "review",
      ],
      [
        "Juan Mejia proposed a new price",
        "Proposed today 9/30 · $18,000 to $20,500 · Water damage",
        "review",
      ],
    ]
  );
  const waiting = buildSentScopeRows([juanSubmitted()], [], now, accepted, [
    { ...change, status: "pending", decided_at: null },
  ]);
  assert.equal(waiting[0].action, "change");
});
