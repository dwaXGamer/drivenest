"use client";

import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

type DashLink = { href: string; label: string; icon: string; count?: number; exact?: boolean };

export function DashSide({ title, head, groups, foot }: {
  title: string;
  head: React.ReactNode;
  groups: { label?: string; links: DashLink[] }[];
  foot?: { href: string; label: string; icon: string }[];
}) {
  const path = usePathname();
  const isOn = (l: DashLink) => (l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/"));
  return (
    <aside className="side" aria-label={title}>
      <div className="side-head">{head}</div>
      <nav className="side-nav" aria-label={`${title} menu`}>
        {groups.map((g, i) => (
          <div key={i} className="side-group">
            {g.label && <div className="side-label">{g.label}</div>}
            {g.links.map((l) => {
              const on = isOn(l);
              return (
                <a key={l.href} href={l.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
                  <Icon name={l.icon} />
                  <span>{l.label}</span>
                  {l.count ? <span className="count">{l.count}</span> : null}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      {foot && foot.length > 0 && (
        <div className="side-foot">
          {foot.map((l) => <a key={l.href} href={l.href}><Icon name={l.icon} /><span>{l.label}</span></a>)}
        </div>
      )}
    </aside>
  );
}

export function SideUser({ name, role, children }: { name: string; role: string; children: React.ReactNode }) {
  return (
    <div className="side-user">
      {children}
      <div>
        <strong>{name}</strong>
        <span>{role}</span>
      </div>
    </div>
  );
}
