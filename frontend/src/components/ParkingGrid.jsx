import { CircleDot, Plus } from "lucide-react";
import { getWheelMeta, isSpaceOccupied } from "../utils/formatters";
import { WheelCategoryIcon } from "./VehicleIcons";

export default function ParkingGrid({ spaces = [], compact = false, showLotName = false, onSelectSpace }) {
  const categories = [...new Set(spaces.map(s => Number(s.wheelCategory)))].sort((a, b) => a - b);

  if (!spaces.length) {
    return (
      <div className="empty-state">
        <CircleDot size={28} />
        <strong>No parking bays to display</strong>
        <span>Configure capacity in Capacity Studio or adjust your filters.</span>
      </div>
    );
  }

  return (
    <div className="space-groups">
      {categories.map(category => {
        const meta = getWheelMeta(category);
        const group = spaces.filter(s => Number(s.wheelCategory) === category);
        const occupied = group.filter(isSpaceOccupied).length;
        const available = group.length - occupied;

        return (
          <section className="space-group" key={category}>
            <div className="space-group-head">
              <div className="space-group-title">
                <div className={`category-badge ${meta.accentClass}`} style={{ width: 34, height: 34 }}>
                  <WheelCategoryIcon wheels={category} size={17} />
                </div>
                <div>
                  <h3>{meta.label}</h3>
                  <p>
                    <strong style={{ color: "var(--lime)" }}>{available} open</strong>
                    <span>·</span>
                    <strong style={{ color: "var(--amber)" }}>{occupied} occupied</strong>
                  </p>
                </div>
              </div>
              <span className="capacity-pill">{group.length} BAYS</span>
            </div>

            <div className={`space-grid ${compact ? "space-grid-compact" : ""}`}>
              {group.map((space, index) => {
                const occ = isSpaceOccupied(space);
                const interactive = Boolean(onSelectSpace);
                const Tag = interactive ? "button" : "div";

                return (
                  <Tag
                    type={interactive ? "button" : undefined}
                    className={`space-tile ${occ ? "occupied" : "vacant"} ${interactive ? "clickable" : ""}`}
                    key={space.id || `${category}-${index}`}
                    style={{ animationDelay: `${Math.min(index * 18, 240)}ms` }}
                    onClick={interactive ? () => onSelectSpace(space) : undefined}
                    title={
                      occ
                        ? `${space.slotNumber} — Occupied by ${space.occupiedByVehicleLicensePlate || "vehicle"}`
                        : `${space.slotNumber} — Available (click to park)`
                    }
                  >
                    <div className="space-tile-top">
                      <div>
                        <div className="slot-code">{space.slotNumber || String(index + 1).padStart(2, "0")}</div>
                        {showLotName && space.parkingLotName && (
                          <div className="space-lot-tag">{space.parkingLotName}</div>
                        )}
                      </div>
                      <WheelCategoryIcon wheels={category} size={15} />
                    </div>

                    <div className="space-center-art">
                      {occ ? (
                        <WheelCategoryIcon wheels={category} size={compact ? 26 : 31} />
                      ) : interactive ? (
                        <span className="space-open-label" style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <Plus size={12} /> OPEN
                        </span>
                      ) : (
                        <span className="space-open-label">OPEN</span>
                      )}
                    </div>

                    <div className="space-tile-foot">
                      {occ ? (
                        <span className="space-plate-mini">
                          {space.occupiedByVehicleLicensePlate || "PARKED"}
                        </span>
                      ) : (
                        <strong>AVAILABLE</strong>
                      )}
                    </div>
                  </Tag>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
