import { authorizeMail, json } from "../../../(tools)/marketing/server";
import { folders } from "../../../mailbox.mjs";

/** The threads in one folder (?folder=inbox|sent|archived), latest first,
    and the unread count for the tab. */
export async function GET(request: Request) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const folder = new URL(request.url).searchParams.get("folder") ?? "inbox";
  if (!folders.includes(folder)) return json(400, { error: "invalid_request" });
  const [threads, unread] = await Promise.all([mailbox.list(folder), mailbox.unreadCount()]);
  return json(200, { threads, unread });
}
