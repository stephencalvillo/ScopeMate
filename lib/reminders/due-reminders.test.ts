import assert from "node:assert/strict";
import test from "node:test";
import {
  findContractorReminders,
  findHomeownerReminders,
  type ReminderInvitation,
} from "./due-reminders";

const NOW = new Date("2027-01-10T17:00:00.000Z");
const daysAgo = (days: number) =>
  new Date(NOW.getTime() - days * 86_400_000).toISOString();

function invite(overrides: Partial<ReminderInvitation> = {}): ReminderInvitation {
  return {
    id: "i1",
    project_id: "p1",
    invited_by: "homeowner",
    contractor_user_id: null,
    contractor_name: "Contractor",
    contractor_email: "sam@example.com",
    invitation_token: "token",
    status: "pending",
    created_at: daysAgo(4),
    expires_at: daysAgo(-26),
    first_accessed_at: null,
    last_accessed_at: null,
    contractor_reminded_at: null,
    homeowner_reminded_at: null,
    estimate: null,
    project: {
      id: "p1",
      title: "Fireplace",
      homeowner_id: "homeowner",
      accepted_estimate_id: null,
    },
    ...overrides,
  };
}

const sent = (days: number, overrides: Partial<ReminderInvitation> = {}) =>
  invite({
    status: "submitted",
    estimate: {
      status: "submitted",
      submitted_at: daysAgo(days),
      updated_at: daysAgo(days),
    },
    ...overrides,
  });

const contractors = (...rows: ReminderInvitation[]) =>
  findContractorReminders(rows, NOW);
const homeowners = (...rows: ReminderInvitation[]) =>
  findHomeownerReminders(rows, NOW);

test("reminds a contractor who hasn't opened the link after 3 days", () => {
  assert.equal(contractors(invite({ created_at: daysAgo(2.9) })).length, 0);
  assert.deepEqual(
    contractors(invite()).map((reminder) => reminder.opened),
    [false]
  );
});

test("counts from the contractor's last visit or draft edit", () => {
  const opened = { created_at: daysAgo(8), first_accessed_at: daysAgo(7) };
  assert.equal(
    contractors(invite({ ...opened, last_accessed_at: daysAgo(1) })).length,
    0
  );
  assert.equal(
    contractors(
      invite({
        ...opened,
        status: "in_review",
        last_accessed_at: daysAgo(6),
        estimate: { status: "draft", submitted_at: null, updated_at: daysAgo(1) },
      })
    ).length,
    0
  );
  assert.deepEqual(
    contractors(invite({ ...opened, last_accessed_at: daysAgo(4) })).map(
      (reminder) => reminder.opened
    ),
    [true]
  );
});

test("leaves contractors alone when there is nothing to do", () => {
  const project = invite().project;
  for (const row of [
    invite({ contractor_reminded_at: daysAgo(1) }),
    invite({ created_at: daysAgo(15) }),
    invite({ expires_at: daysAgo(0.1) }),
    invite({ status: "revoked" }),
    invite({ status: "closed_out" }),
    sent(4),
    invite({ project: { ...project, accepted_estimate_id: "e1" } }),
    invite({ project: { ...project, homeowner_id: null } }),
    invite({ invited_by: "contractor-who-made-it" }),
    invite({ contractor_user_id: "homeowner" }),
  ]) {
    assert.equal(contractors(row).length, 0);
  }
});

test("someone sent the project twice gets one reminder, or none if they answered", () => {
  const second = invite({ id: "i2", contractor_email: "Sam@Example.com " });
  assert.equal(contractors(invite(), second).length, 1);
  assert.equal(contractors(sent(1), second).length, 0);
  assert.equal(
    contractors(invite({ contractor_reminded_at: daysAgo(1) }), second).length,
    0
  );
});

test("reminds a homeowner once per project, with every waiting estimate", () => {
  assert.equal(homeowners(sent(2)).length, 0);
  const [reminder] = homeowners(sent(4), sent(1, { id: "i2" }));
  assert.deepEqual(
    reminder.waiting.map((row) => row.id),
    ["i1", "i2"]
  );
});

test("leaves homeowners alone when there is nothing to answer", () => {
  const project = invite().project;
  const declined = { status: "declined", submitted_at: daysAgo(4), updated_at: daysAgo(4) };
  for (const row of [
    invite(),
    sent(15),
    sent(4, { homeowner_reminded_at: daysAgo(1) }),
    sent(4, { estimate: declined }),
    sent(4, { status: "revoked" }),
    sent(4, { project: { ...project, accepted_estimate_id: "e1" } }),
    sent(4, { project: { ...project, homeowner_id: null } }),
  ]) {
    assert.equal(homeowners(row).length, 0);
  }
});
