import { CarFront, CheckCircle2, CircleDot } from "lucide-react";

export default function ParkingGrid({ spaces = [], compact = false }) {
  const categories = [...new Set(spaces.map(s => Number(s.wheelCategory)))].sort((a,b) => a-b);
  if (!spaces.length) return <div className="empty-state"><CircleDot size={26}/><strong>No parking spaces configured</strong><span>Open Configuration to add parking capacity.</span></div>;
  return (
    <div className="space-groups">
      {categories.map(category => {
        const group = spaces.filter(s => Number(s.wheelCategory) === category);
        const occupied = group.filter(s => s.occupied ?? s.isOccupied).length;
        return (
          <section className="space-group" key={category}>
            <div className="space-group-head">
              <div><h3>{category}-wheel spaces</h3><p>{occupied} occupied <span>·</span> {group.length - occupied} available</p></div>
              <span className="capacity-pill">{group.length} TOTAL</span>
            </div>
            <div className={`space-grid ${compact ? "space-grid-compact" : ""}`}>
              {group.map((space, index) => {
                const isOccupied = Boolean(space.occupied ?? space.isOccupied);
                return (
                  <div className={`space-tile ${isOccupied ? "occupied" : "vacant"}`} key={space.id || `${category}-${index}`} title={isOccupied ? `Occupied by ${space.occupiedByVehicleLicensePlate || "vehicle"}` : "Available"}>
                    <div className="space-tile-top"><span>{space.slotNumber || String(index + 1).padStart(2,"0")}</span>{isOccupied ? <CarFront size={17}/> : <CheckCircle2 size={16}/>}</div>
                    <div className="space-car">{isOccupied ? <CarFront size={compact ? 22 : 27}/> : <span className="vacant-dash">—</span>}</div>
                    <strong>{isOccupied ? "OCCUPIED" : "AVAILABLE"}</strong>
                    {isOccupied && <small>{space.occupiedByVehicleLicensePlate || "Vehicle parked"}</small>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}