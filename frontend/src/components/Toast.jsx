import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div className={`toast ${isError ? "error" : ""}`} role="status">
      {isError ? <AlertCircle size={17} style={{ color: "var(--orange)", flex: "none" }} /> : <CheckCircle2 size={17} style={{ color: "#34d399", flex: "none" }} />}
      <span>{toast.message}</span>
      <button onClick={onClose} aria-label="Dismiss notification">
        <X size={15} />
      </button>
    </div>
  );
}
