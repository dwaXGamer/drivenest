"use client";

import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

// Signed-in work areas get a one line footer instead of the full marketing one.
const APP_PATHS = ["/trips", "/hosting", "/admin", "/account", "/messages", "/notifications", "/favourites"];

export function isAppPath(path: string) {
  return APP_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
}

export function FooterGate({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  if (!isAppPath(path)) return <>{children}</>;
  return (
    <footer className="foot-slim">
      <div className="wrap">
        <span>&copy; {new Date().getFullYear()} {SITE.long}</span>
        <nav aria-label="Help">
          <a href="/help">Help</a>
          <a href="/rules">Rules</a>
          <a href={`mailto:${SITE.support}`}>Contact support</a>
        </nav>
      </div>
    </footer>
  );
}
