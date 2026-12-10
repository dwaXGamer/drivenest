import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Help", description: "Answers to common questions about renting and hosting on DriveNest." };

const FAQ: [string, string][] = [
  ["Do I pay DriveNest?", "No. You pay the host directly, by EcoCash, bank transfer or cash, once they accept your request. DriveNest does not take payments."],
  ["Can I hire a car with a driver?", "Yes, if the host offers one. Tick 'With the host's driver' when you request. You do not need a licence or a deposit for trips with a driver."],
  ["What is the deposit for?", "It covers fuel, extra km or damage. You pay it to the host at pick up and get it back at return. If the host keeps any of it, they must explain why in the booking."],
  ["Why was my request declined or expired?", "Hosts can decline with a reason, for example the car is in service. If they do not answer in time, the request closes on its own so you are not left waiting. Try another car for the same dates."],
  ["How do I prove what the car was like?", "The host records the km and fuel at pick up and return in the booking. Take your own photos too, and send them in the booking's messages."],
  ["Can I drive to South Africa, Zambia or Mozambique?", "Only cars marked 'Cross border allowed'. Say where you are going when you request, and the host gives you the papers needed at the border."],
  ["Who sees my licence and ID?", "Only the DriveNest team. Files are encrypted when you upload them. Hosts only see whether your licence was checked, and they check the physical card at pick up."],
  ["I forgot my password.", "Use 'Forgot your password' on the sign in page. We send a 6 digit code to your phone and email."],
];

export default async function Help() {
  const user = await currentUser();
  const team = await db.user.findFirst({ where: { role: "ADMIN", status: "ACTIVE" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  return (
    <div className="wrap">
      <div className="page-head"><span className="eyebrow">Help</span><h1>Questions and support</h1></div>
      <div className="trip-grid section">
        <div className="faq card pad-lg">
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
        <aside className="card pad">
          <h2>Talk to us</h2>
          <p className="soft">For a problem with a booking, include the booking number (it starts with DN-).</p>
          {user && team && user.id !== team.id ? <a className="btn block" href={`/messages/${team.id}`}>Message the DriveNest team</a> : !user ? <a className="btn block" href="/login?next=/help">Sign in to message us</a> : null}
          <p className="small mt">Or email <a href={`mailto:${SITE.support}`}>{SITE.support}</a></p>
        </aside>
      </div>
    </div>
  );
}
