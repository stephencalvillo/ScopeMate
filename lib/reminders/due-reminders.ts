/** Quiet days before a reminder goes out. */
export const REMIND_AFTER_DAYS = 3;
/** Anything quiet for longer than this is left alone. */
export const STOP_AFTER_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ReminderEstimate = {
  status: string;
  submitted_at: string | null;
  updated_at: string;
};

export type ReminderInvitation = {
  id: string;
  project_id: string;
  invited_by: string;
  contractor_user_id: string | null;
  contractor_name: string;
  contractor_email: string;
  invitation_token: string;
  status: string;
  created_at: string;
  expires_at: string;
  first_accessed_at: string | null;
  last_accessed_at: string | null;
  contractor_reminded_at: string | null;
  homeowner_reminded_at: string | null;
  estimate: ReminderEstimate | null;
  project: {
    id: string;
    title: string;
    homeowner_id: string | null;
    accepted_estimate_id: string | null;
  };
};

export type ContractorReminder = {
  invitation: ReminderInvitation;
  opened: boolean;
};

export type HomeownerReminder = {
  project: ReminderInvitation["project"] & { homeowner_id: string };
  /** Every estimate on the project still waiting for an answer. */
  waiting: ReminderInvitation[];
};

function isDue(since: number, now: Date) {
  const quietFor = now.getTime() - since;
  return (
    quietFor >= REMIND_AFTER_DAYS * DAY_MS &&
    quietFor <= STOP_AFTER_DAYS * DAY_MS
  );
}

function latest(...dates: (string | null | undefined)[]) {
  return Math.max(
    ...dates.filter((date): date is string => Boolean(date)).map(Date.parse)
  );
}

function groupBy<T>(rows: T[], key: (row: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group) group.push(row);
    else groups.set(key(row), [row]);
  }
  return [...groups.values()];
}

/**
 * Contractors a homeowner sent a project to who haven't sent an estimate.
 * Someone sent the same project twice counts as one person.
 */
export function findContractorReminders(
  invitations: ReminderInvitation[],
  now: Date
): ContractorReminder[] {
  const people = groupBy(
    invitations,
    (row) => `${row.project_id}|${row.contractor_email.trim().toLowerCase()}`
  );

  return people.flatMap((rows) => {
    if (rows.some((row) => row.contractor_reminded_at)) return [];
    if (rows.some((row) => ["submitted", "closed_out"].includes(row.status))) {
      return [];
    }

    const open = rows.filter(
      (row) =>
        ["pending", "in_review"].includes(row.status) &&
        (!row.estimate || row.estimate.status === "draft") &&
        Date.parse(row.expires_at) > now.getTime() &&
        !row.project.accepted_estimate_id &&
        // Not the contractor's own link to a project they made themselves.
        row.project.homeowner_id !== null &&
        row.invited_by === row.project.homeowner_id &&
        row.contractor_user_id !== row.project.homeowner_id
    );
    if (open.length === 0) return [];

    const lastActive = Math.max(
      ...open.map((row) =>
        latest(row.created_at, row.last_accessed_at, row.estimate?.updated_at)
      )
    );
    if (!isDue(lastActive, now)) return [];

    // The link they've used, or else the newest one.
    const invitation = [...open].sort(
      (a, b) =>
        Number(Boolean(b.first_accessed_at)) -
          Number(Boolean(a.first_accessed_at)) ||
        Date.parse(b.created_at) - Date.parse(a.created_at)
    )[0];
    return [{ invitation, opened: Boolean(invitation.first_accessed_at) }];
  });
}

/** Homeowners with estimates they haven't answered: one reminder per project. */
export function findHomeownerReminders(
  invitations: ReminderInvitation[],
  now: Date
): HomeownerReminder[] {
  return groupBy(invitations, (row) => row.project_id).flatMap((rows) => {
    const { project } = rows[0];
    if (!project.homeowner_id || project.accepted_estimate_id) return [];
    if (rows.some((row) => row.homeowner_reminded_at)) return [];

    const waiting = rows.filter(
      (row) =>
        row.status === "submitted" &&
        row.estimate?.status === "submitted" &&
        row.estimate.submitted_at !== null
    );
    const isAnyDue = waiting.some((row) =>
      isDue(Date.parse(row.estimate!.submitted_at!), now)
    );
    if (!isAnyDue) return [];

    return [
      { project: { ...project, homeowner_id: project.homeowner_id }, waiting },
    ];
  });
}
