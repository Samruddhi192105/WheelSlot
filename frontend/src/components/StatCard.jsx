export default function StatCard({ label, value, detail, icon: Icon, tone = "lime", trend, progress }) {
  const safeProgress = progress !== undefined ? Math.max(0, Math.min(100, progress)) : null;
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <div className="stat-icon">
          <Icon size={19} strokeWidth={2.2} />
        </div>
        {trend !== undefined && <span className="stat-trend">{trend}</span>}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
      {safeProgress !== null && (
        <div className="stat-bar">
          <div className="stat-bar-fill" style={{ width: `${safeProgress}%` }} />
        </div>
      )}
    </article>
  );
}
