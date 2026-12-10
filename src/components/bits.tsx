import type { BookingStatus, Currency } from "@prisma/client";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/cars";
import { formatMoney } from "@/lib/money";
import { initials } from "@/lib/text";
import { Icon } from "./Icon";

export function Avatar({ user, lg }: { user: { name: string; businessName?: string | null; avatarUrl?: string | null }; lg?: boolean }) {
  const name = user.businessName || user.name;
  const cls = lg ? "avatar lg" : "avatar";
  return user.avatarUrl ? <img className={cls} src={user.avatarUrl} alt="" width={lg ? 64 : 34} height={lg ? 64 : 34} /> : <span className={cls} aria-hidden="true">{initials(name)}</span>;
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`badge ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Plate({ children, amber }: { children: React.ReactNode; amber?: boolean }) {
  return <span className={amber ? "plate amber" : "plate"}>{children}</span>;
}

export function Money({ cents, currency }: { cents: number; currency: Currency }) {
  return <>{formatMoney(cents, currency)}</>;
}

export function Empty({ icon = "car", title, children }: { icon?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <Icon name={icon} />
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function PageHead({ title, sub, crumbs, children }: { title: string; sub?: React.ReactNode; crumbs?: { href: string; label: string }[]; children?: React.ReactNode }) {
  return (
    <div className="page-head">
      {crumbs && <div className="crumbs">{crumbs.map((c, i) => <span key={c.href}>{i > 0 && " / "}<a href={c.href}>{c.label}</a></span>)}</div>}
      <div className="row between top">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs({ tabs, active }: { tabs: { key: string; label: string; href: string; n?: number }[]; active: string }) {
  return (
    <nav className="tabstrip" aria-label="Filter">
      {tabs.map((t) => (
        <a key={t.key} href={t.href} className={t.key === active ? "on" : undefined} aria-current={t.key === active ? "page" : undefined}>
          {t.label}{t.n !== undefined && <span className="n">{t.n}</span>}
        </a>
      ))}
    </nav>
  );
}
