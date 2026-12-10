import { addDays, todayISO } from "@/lib/dates";

/** Two months of availability. Taken ranges are [start, end): the end day is free. */
export function Calendar({ taken, months = 2 }: { taken: { startDate: Date; endDate: Date }[]; months?: number }) {
  const today = todayISO();
  const isTaken = (iso: string) => taken.some((t) => iso >= t.startDate.toISOString().slice(0, 10) && iso < t.endDate.toISOString().slice(0, 10));
  const first = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  const out = [];
  for (let m = 0; m < months; m++) {
    const d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + m, 1));
    const label = d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    const lead = (d.getUTCDay() + 6) % 7; // Monday first
    const daysIn = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(<span key={`b${i}`} />);
    for (let day = 1; day <= daysIn; day++) {
      const iso = addDays(d.toISOString().slice(0, 10), day - 1);
      const cls = iso < today ? "past" : isTaken(iso) ? "taken" : "free";
      cells.push(<span key={iso} className={`${cls}${iso === today ? " today" : ""}`} title={cls === "taken" ? "Booked" : undefined}>{day}</span>);
    }
    out.push(
      <div className="month" key={label}>
        <h4>{label}</h4>
        <div className="days">
          {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span key={i} className="dow">{x}</span>)}
          {cells}
        </div>
      </div>,
    );
  }
  return (
    <>
      <div className="months">{out}</div>
      <div className="legend"><span><i />Free</span><span><i className="taken" />Booked or closed</span></div>
    </>
  );
}
