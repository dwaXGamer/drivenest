import { currentUser, displayName, isHost } from "@/lib/auth";
import { headerCounts } from "@/lib/counts";
import { logout } from "@/actions/auth";
import { Avatar } from "./bits";
import { NavLink } from "./NavLink";
import { SITE } from "@/lib/site";

export function Logo({ light }: { light?: boolean }) {
  return (
    <a href="/" className={light ? "logo light" : "logo"} aria-label={`${SITE.name} home`}>
      <svg className="logo-mark" viewBox="0 0 40 40" aria-hidden="true">
        <path className="lm-nest" d="M3 20 20 5l17 15h-5.5L20 10 8.5 20Z" />
        <path className="lm-road" d="M11 37l5-14h8l5 14Z" />
        <path className="lm-lane" d="M20 24v12" />
      </svg>
      <span className="logo-word">Drive<b>Nest</b></span>
    </a>
  );
}

export async function Header() {
  const user = await currentUser();
  const host = !!user && isHost(user);
  const admin = user?.role === "ADMIN";
  const counts = user ? await headerCounts(user.id, host) : { messages: 0, notes: 0, requests: 0 };

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="top">
        <div className="wrap">
          <div className="bar glass">
            <Logo />
            <nav className="links" aria-label="Main">
              <NavLink href="/cars">Find a car</NavLink>
              {admin ? <NavLink href="/admin">Admin</NavLink>
                : host ? <NavLink href="/hosting" badge={counts.requests}>Hosting</NavLink>
                : <NavLink href="/host">List your car</NavLink>}
              {user && !admin ? <NavLink href="/trips">My trips</NavLink> : <NavLink href="/how-it-works">How it works</NavLink>}
            </nav>
            <nav className="nav" aria-label="Account">
              {user && <NavLink href="/messages" className="hide-sm" icon="chat" label="Messages" badge={counts.messages} />}
              {user && <NavLink href="/notifications" className="hide-sm" icon="bell" label="Notifications" badge={counts.notes} />}
              {user ? (
                <details className="menu">
                  <summary aria-label="Account menu"><Avatar user={user} /></summary>
                  <div className="menu-pop">
                    <div className="who"><strong>{displayName(user)}</strong><span className="small muted">{user.email}</span></div>
                    {admin && <a href="/admin">Admin</a>}
                    {host && <a href="/hosting">Hosting{counts.requests > 0 ? ` (${counts.requests} waiting)` : ""}</a>}
                    {!admin && <a href="/trips">My trips</a>}
                    {!admin && <a href="/favourites">Saved cars</a>}
                    <a href="/messages">Messages{counts.messages > 0 ? ` (${counts.messages})` : ""}</a>
                    <a href="/notifications">Notifications{counts.notes > 0 ? ` (${counts.notes})` : ""}</a>
                    {host && <a href={`/hosts/${user.id}`}>My public profile</a>}
                    {!admin && !host && <a href="/host">List your car</a>}
                    <a href="/account">Account and licence</a>
                    <form action={logout}><button type="submit">Sign out</button></form>
                  </div>
                </details>
              ) : (
                <>
                  <a className="signin" href="/login">Sign in</a>
                  <a className="btn sm hide-xs" href="/register">Join free</a>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>
      <nav className="tabs glass" aria-label="Quick">
        <NavLink href="/" icon="home" exact>Home</NavLink>
        <NavLink href="/cars" icon="search">Cars</NavLink>
        {admin ? <NavLink href="/admin/bookings" icon="calendar">Bookings</NavLink>
          : user ? <NavLink href="/trips" icon="key">Trips</NavLink>
          : <NavLink href="/host" icon="car">Host</NavLink>}
        {admin ? <NavLink href="/admin" icon="shield">Admin</NavLink>
          : host ? <NavLink href="/hosting" icon="car" badge={counts.requests}>Hosting</NavLink>
          : user ? <NavLink href="/notifications" icon="bell" badge={counts.notes}>Alerts</NavLink>
          : null}
        {user ? <NavLink href="/messages" icon="chat" badge={counts.messages}>Chat</NavLink> : <NavLink href="/login" icon="user">Sign in</NavLink>}
      </nav>
    </>
  );
}
