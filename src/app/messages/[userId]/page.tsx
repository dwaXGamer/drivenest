import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { carTitle } from "@/lib/cars";
import { formatDateTime } from "@/lib/text";
import { ChatShell } from "@/components/ChatShell";
import { ChatForm, ChatLive } from "@/components/Chat";
import { Avatar, Plate } from "@/components/bits";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Messages" };

export default async function Thread({ params, searchParams }: { params: Promise<{ userId: string }>; searchParams: Promise<{ car?: string; booking?: string }> }) {
  const { userId } = await params;
  const sp = await searchParams;
  const me = await requireUser(`/messages/${userId}`);
  if (userId === me.id) notFound();
  const other = await db.user.findUnique({ where: { id: userId.slice(0, 40) }, select: { id: true, name: true, businessName: true, avatarUrl: true, role: true, hostStatus: true } });
  if (!other) notFound();

  await db.message.updateMany({ where: { fromId: other.id, toId: me.id, readAt: null }, data: { readAt: new Date() } });
  const msgs = await db.message.findMany({
    where: { OR: [{ fromId: me.id, toId: other.id }, { fromId: other.id, toId: me.id }] },
    orderBy: { createdAt: "desc" }, take: 200,
    include: { booking: { select: { number: true } }, car: { select: { make: true, model: true, year: true } } },
  });
  msgs.reverse();
  const car = sp.car ? await db.car.findFirst({ where: { id: sp.car.slice(0, 40), hostId: other.id }, select: { id: true, make: true, model: true, year: true } }) : null;
  const booking = sp.booking ? await db.booking.findFirst({ where: { id: sp.booking.slice(0, 40), OR: [{ renterId: me.id, hostId: other.id }, { hostId: me.id, renterId: other.id }] }, select: { id: true, number: true } }) : null;
  const name = other.businessName || other.name;
  const draft = msgs.length === 0 && car ? `Hi, I am interested in your ${carTitle(car)}. ` : undefined;

  return (
    <div className="wrap section">
      <ChatShell userId={me.id} active={other.id}>
        <div className="chat-top">
          <a href="/messages" aria-label="All conversations"><Icon name="back" /></a>
          <Avatar user={other} />
          <div className="grow"><strong className="strong">{name}</strong><div className="tiny muted">{other.role === "ADMIN" ? "DriveNest team" : other.hostStatus === "ACTIVE" ? <a href={`/hosts/${other.id}`}>Host profile</a> : "Member"}</div></div>
          {booking && <Plate>{booking.number}</Plate>}
          {car && !booking && <span className="badge blue">{carTitle(car)}</span>}
        </div>
        <div className="chat-body" id="chat-body">
          {msgs.length === 0 && <p className="center small muted">Say hello. Keep payment and pick up details here so there is a record. Never share passwords or codes.</p>}
          {msgs.map((m) => (
            <div key={m.id} className={`bubble ${m.fromId === me.id ? "me" : "them"}`}>
              {m.booking ? <span className="ctx">Booking {m.booking.number}</span> : m.car ? <span className="ctx">{carTitle(m.car)}</span> : null}
              {m.body}
              <time className="tiny" dateTime={m.createdAt.toISOString()}>{formatDateTime(m.createdAt)}{m.fromId === me.id && m.readAt ? " · seen" : ""}</time>
            </div>
          ))}
        </div>
        <ChatForm toId={other.id} bookingId={booking?.id} carId={car?.id} draft={draft} />
        <ChatLive count={msgs.length} />
      </ChatShell>
    </div>
  );
}
