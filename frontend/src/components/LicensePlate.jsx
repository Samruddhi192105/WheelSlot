export default function LicensePlate({ plate, size = "md", placeholder = "MH12AB1234" }) {
  const text = (plate || "").trim().toUpperCase() || placeholder;
  const cls = size === "lg" ? "plate-badge lg" : size === "sm" ? "plate-badge sm" : "plate-badge";
  return (
    <span className={cls} style={plate ? undefined : { opacity: 0.45 }}>
      <span className="plate-badge-strip">WS</span>
      <span className="plate-badge-text">{text}</span>
    </span>
  );
}
