import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ChatShell } from "@/components/ChatShell";

export const metadata: Metadata = { title: "Messages" };

export default async function Messages() {
  const user = await requireUser("/messages");
  return (
    <div className="wrap">
      <div className="page-head"><h1>Messages</h1><p>Agree on pick up times and payment here, so there is a record.</p></div>
      <ChatShell userId={user.id}><div className="chat-empty">Pick a conversation.</div></ChatShell>
    </div>
  );
}
