import { Logo } from "./Header";
import { SITE } from "@/lib/site";

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Logo light />
            <p className="small mt0">{SITE.description}</p>
          </div>
          <div>
            <h4>Renting</h4>
            <a href="/cars">Find a car</a>
            <a href="/cars?driver=1">Hire with a driver</a>
            <a href="/cars?type=PICKUP">Bakkies</a>
            <a href="/cars?type=MINIBUS">Minibuses</a>
          </div>
          <div>
            <h4>Hosting</h4>
            <a href="/host">List your car</a>
            <a href="/how-it-works#hosts">How hosting works</a>
            <a href="/rules">Rules for hosts</a>
          </div>
          <div>
            <h4>Help</h4>
            <a href="/how-it-works">How it works</a>
            <a href="/help">Questions and support</a>
            <a href="/rules">Community rules</a>
            <a href={`mailto:${SITE.support}`}>{SITE.support}</a>
          </div>
        </div>
        <div className="foot-base">
          <span>&copy; {new Date().getFullYear()} {SITE.long}</span>
          <span>Payments are made directly to hosts. Always check the car and the paperwork at pick up.</span>
        </div>
      </div>
    </footer>
  );
}
