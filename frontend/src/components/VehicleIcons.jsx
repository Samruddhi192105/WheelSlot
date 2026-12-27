import { Bike, CarFront, Truck } from "lucide-react";

export function WheelIcon({ wheels, size = 16 }) {
  const count = Number(wheels);
  if (count === 2) return <Bike size={size} strokeWidth={1.9} />;
  if (count === 3) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 16V9a3 3 0 0 1 3-3h6l4 4v6" />
        <path d="M4 12h13M10 6v6" />
        <circle cx="7" cy="17.5" r="2" />
        <circle cx="17" cy="17.5" r="2" />
        <path d="M9 17.5h6" />
      </svg>
    );
  }
  if (count === 4) return <CarFront size={size} strokeWidth={1.9} />;
  return <Truck size={size} strokeWidth={1.9} />;
}

export function WheelSlotLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" strokeOpacity="0.45" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
      <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
