import type { Metadata } from "next";
import { db } from "@/lib/db";
import { channelReady } from "@/lib/messaging";
import { formatDateTime } from "@/lib/text";
import { retryOutbox } from "@/actions/admin";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "Messages out" };

export default async function Outbox() {
  const list = await db.outbox.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const tone = { QUEUED: "amber", SENT: "green", FAILED: "red", SKIPPED: "" } as const;
  return (
    <>
      <PageHead title="Messages out" sub="SMS, WhatsApp and email alerts. Failed ones are retried by the daily sweep.">
        <form action={retryOutbox}><button className="btn ghost sm">Retry now</button></form>
      </PageHead>
      <p className="small soft">Email provider: {channelReady("EMAIL") ? "ready" : "not set up (RESEND_API_KEY)"}. Phone provider: {channelReady("SMS") ? "ready" : "not set up (Twilio)"}.</p>
      <div className="card table-wrap">
        {list.length === 0 ? <Empty icon="outbox" title="Nothing sent yet" /> : (
          <table className="table">
            <thead><tr><th>When</th><th>Channel</th><th>To</th><th>Message</th><th>Status</th></tr></thead>
            <tbody>{list.map((m) => (
              <tr key={m.id}>
                <td className="small nowrap">{formatDateTime(m.createdAt)}</td><td className="small">{m.channel.toLowerCase()}</td><td className="small">{m.to}</td>
                <td className="small">{/\bcode is \d{6}\b/.test(m.body) ? "One-time code (hidden)" : `${m.subject ? `${m.subject}: ` : ""}${m.body.slice(0, 120)}`}{m.error && <div className="tiny muted">{m.error}</div>}</td>
                <td><span className={`badge ${tone[m.status]}`}>{m.status.toLowerCase()}</span></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
