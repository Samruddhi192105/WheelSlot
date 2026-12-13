import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const good = toast.type === "success";
  const Icon = good ? CheckCircle2 : AlertCircle;
  return (
    <div className={`toast ${good ? "toast-success" : "toast-error"}`} role="status">
      <Icon size={19}/><span>{toast.message}</span>
      <button onClick={onClose} aria-label="Dismiss"><X size={16}/></button>
    </div>
  );
}