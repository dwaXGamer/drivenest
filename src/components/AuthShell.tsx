export function AuthShell({ title, sub, children }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-art">
        <div>
          <span className="eyebrow">DriveNest Zimbabwe</span>
          <h2>Hire from people who know the roads.</h2>
          <p>Every host is checked before their cars go live. Prices are set per day, in USD or ZiG, and shown in full before you book.</p>
        </div>
      </div>
      <div className="auth-form">
        <div>
          <h1>{title}</h1>
          {sub && <p className="soft">{sub}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
