import "server-only";

import {
  SHARE_LINK_PLACEHOLDER_EMAIL,
  SHARE_LINK_PLACEHOLDER_NAME,
} from "@/lib/contractor/project-share";
import { createServiceClient } from "@/lib/db/supabase";
import {
  buildContractorReminderEmail,
  buildHomeownerReminderEmail,
  sendReminderEmail,
} from "@/lib/email/send-reminder-emails";
import {
  findContractorReminders,
  findHomeownerReminders,
  type ReminderEstimate,
  type ReminderInvitation,
} from "@/lib/reminders/due-reminders";

/** Links last 30 days, and estimates are chased for 14 more at most. */
const LOOK_BACK_DAYS = 45;
/** Keeps one run short and within the email provider's pace. */
const MAX_EMAILS_PER_RUN = 50;
const EMAIL_GAP_MS = 600;

type ReminderColumn = "contractor_reminded_at" | "homeowner_reminded_at";
type Person = { id: string; name: string | null; email: string };

async function loadInvitations(now: Date): Promise<ReminderInvitation[]> {
  const since = new Date(now.getTime() - LOOK_BACK_DAYS * 86_400_000);
  const { data, error } = await createServiceClient()
    .from("contractor_invitations")
    .select(
      `id, project_id, invited_by, contractor_user_id, contractor_name,
       contractor_email, invitation_token, status, created_at, expires_at,
       first_accessed_at, last_accessed_at, contractor_reminded_at,
       homeowner_reminded_at,
       project:projects!inner(id, title, homeowner_id, accepted_estimate_id),
       contractor_estimates(status, submitted_at, updated_at)`
    )
    // Visitors who never gave an email can't be reminded.
    .neq("contractor_email", SHARE_LINK_PLACEHOLDER_EMAIL)
    .gt("created_at", since.toISOString())
    .order("created_at", { ascending: false });
  if (error) throw error;

  return (data ?? []).map((row) => {
    const { contractor_estimates: estimates, ...invitation } =
      row as unknown as Omit<ReminderInvitation, "estimate"> & {
        contractor_estimates: ReminderEstimate | ReminderEstimate[] | null;
      };
    return { ...invitation, estimate: [estimates ?? []].flat()[0] ?? null };
  });
}

async function loadPeople(ids: string[]) {
  if (ids.length === 0) return new Map<string, Person>();
  const { data, error } = await createServiceClient()
    .from("users")
    .select("id, name, email")
    .in("id", [...new Set(ids)]);
  if (error) throw error;
  return new Map((data as Person[]).map((person) => [person.id, person]));
}

/**
 * Marks the reminder as sent before sending it, so overlapping runs can't
 * email twice. If sending fails, the mark is removed and tomorrow's run retries.
 */
async function sendOnce(
  column: ReminderColumn,
  invitationIds: string[],
  send: () => Promise<void>
) {
  const supabase = createServiceClient();
  // The first row decides who sends; the rest are marked along with it.
  const [first, ...rest] = [...invitationIds].sort();
  const { data: claimed, error } = await supabase
    .from("contractor_invitations")
    .update({ [column]: new Date().toISOString() })
    .eq("id", first)
    .is(column, null)
    .select("id");
  if (error) throw error;
  if (!claimed || claimed.length === 0) return false;

  try {
    await send();
  } catch (sendError) {
    await supabase
      .from("contractor_invitations")
      .update({ [column]: null })
      .eq("id", first);
    throw sendError;
  }

  if (rest.length > 0) {
    await supabase
      .from("contractor_invitations")
      .update({ [column]: new Date().toISOString() })
      .in("id", rest);
  }
  return true;
}

/** Sends every reminder that is due. Run once a day. */
export async function sendDueReminders(now = new Date()) {
  const invitations = await loadInvitations(now);
  const contractorReminders = findContractorReminders(invitations, now);
  const homeownerReminders = findHomeownerReminders(invitations, now);
  const people = await loadPeople([
    ...contractorReminders.map(({ invitation }) => invitation.invited_by),
    ...homeownerReminders.map(({ project }) => project.homeowner_id),
  ]);

  const jobs: (() => Promise<boolean>)[] = [
    ...homeownerReminders.map(({ project, waiting }) => async () => {
      const homeowner = people.get(project.homeowner_id);
      if (!homeowner?.email) return false;
      return sendOnce(
        "homeowner_reminded_at",
        waiting.map((row) => row.id),
        () =>
          sendReminderEmail(
            homeowner.email,
            buildHomeownerReminderEmail({
              homeownerName: homeowner.name?.trim() || null,
              projectTitle: project.title,
              projectId: project.id,
              estimates: waiting.map((row) => ({
                invitationId: row.id,
                contractorName: row.contractor_name,
              })),
            })
          )
      );
    }),
    ...contractorReminders.map(({ invitation, opened }) => async () =>
      sendOnce("contractor_reminded_at", [invitation.id], () =>
        sendReminderEmail(
          invitation.contractor_email,
          buildContractorReminderEmail({
            contractorName:
              invitation.contractor_name === SHARE_LINK_PLACEHOLDER_NAME
                ? null
                : invitation.contractor_name,
            homeownerName:
              people.get(invitation.invited_by)?.name?.trim() ||
              "The homeowner",
            projectTitle: invitation.project.title,
            reviewToken: invitation.invitation_token,
            expiresAt: new Date(invitation.expires_at),
            opened,
          })
        )
      )
    ),
  ];

  let sent = 0;
  let failed = 0;
  for (const job of jobs.slice(0, MAX_EMAILS_PER_RUN)) {
    try {
      if (await job()) sent += 1;
    } catch (error) {
      failed += 1;
      console.error(
        "Could not send a reminder:",
        error instanceof Error ? error.message : error
      );
    }
    await new Promise((resolve) => setTimeout(resolve, EMAIL_GAP_MS));
  }
  return { sent, failed, due: jobs.length };
}
