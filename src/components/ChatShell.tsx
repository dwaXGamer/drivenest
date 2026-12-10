import { conversations } from "@/lib/messages";
import { timeAgo } from "@/lib/text";
import { Avatar } from "./bits";

export async function ChatShell({ userId, active, children }: { userId: string; active?: string; children: React.ReactNode }) {
  const list = await conversations(userId);
  return (
    <div className={`card chat${active ? " has-thread" : ""}`}>
      <div className="chat-list">
        {list.length === 0 && <p className="pad small muted">No conversations yet. Use Message on a car or a booking to start one.</p>}
        {list.map((c) => {
          const name = c.user!.businessName || c.user!.name;
          return (
            <a key={c.other} href={`/messages/${c.other}`} className={c.other === active ? "on" : undefined}>
              <Avatar user={c.user!} />
              <span className="who"><strong>{name}</strong><span>{c.fromId === userId ? "You: " : ""}{c.body}</span></span>
              <span className="tiny muted">{timeAgo(c.createdAt)}{c.unread > 0 && <span className="badge amber block">{c.unread}</span>}</span>
            </a>
          );
        })}
      </div>
      <div className="chat-main">{children}</div>
    </div>
  );
}
