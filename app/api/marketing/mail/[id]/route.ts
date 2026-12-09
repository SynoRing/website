import { authorizeMail, json } from "../../../../(tools)/marketing/server";

type Context = { params: Promise<{ id: string }> };

/** One thread with its messages. Opening it marks it read. */
export async function GET(request: Request, { params }: Context) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const { id } = await params;
  const found = await mailbox.thread(id);
  if (!found) return json(404, { error: "not_found" });
  if (found.thread.unread) await mailbox.setRead(id, true);
  return json(200, { ...found, thread: { ...found.thread, unread: false } });
}

/** { read?: boolean, archived?: boolean } */
export async function PATCH(request: Request, { params }: Context) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  if (typeof body.archived === "boolean" && !(await mailbox.setArchived(id, body.archived)))
    return json(404, { error: "not_found" });
  if (typeof body.read === "boolean") await mailbox.setRead(id, body.read);
  return json(200, { ok: true });
}

export async function DELETE(request: Request, { params }: Context) {
  const { mailbox, denied } = await authorizeMail(request);
  if (denied) return denied;
  const { id } = await params;
  if (!(await mailbox.remove(id))) return json(404, { error: "not_found" });
  return json(200, { ok: true });
}
