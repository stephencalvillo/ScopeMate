/**
 * User agents of link-preview fetchers and crawlers (iMessage, Slack, email
 * apps, social sites) and command-line tools. Their visits to a share link
 * should never create a review row or count as an open.
 */
const BOT_USER_AGENT =
  /bot\b|bot\/|crawler|spider|facebookexternalhit|facebot|slack|whatsapp|telegram|discord|linkedin|skype|embedly|pinterest|vkshare|google-inspectiontool|googleother|bingpreview|preview|headless|curl\/|wget\/|python-requests|node-fetch|axios\//i;

export function isLinkPreviewBot(userAgent: string | null | undefined) {
  if (!userAgent) return false;
  return BOT_USER_AGENT.test(userAgent);
}
