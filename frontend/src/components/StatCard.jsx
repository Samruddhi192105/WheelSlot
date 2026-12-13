import { ArrowUpRight } from "lucide-react";

export default function StatCard({ label, value, detail, icon: Icon, tone = "blue" }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={20}/></div>
      <div className="stat-meta">{label}<span className="stat-arrow"><ArrowUpRight size={15}/></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </article>
  );
}