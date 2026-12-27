import { ArrowLeftRight, CarFront, X } from "lucide-react";
import { getWheelMeta, isSpaceOccupied } from "../utils/formatters";
import LicensePlate from "./LicensePlate";
import { WheelCategoryIcon } from "./VehicleIcons";

export default function SlotModal({ space, onClose, onRelease, onParkHere, busy }) {
  if (!space) return null;
  const occ = isSpaceOccupied(space);
  const meta = getWheelMeta(space.wheelCategory);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className={`status-tag ${occ ? "status-occupied" : "status-vacant"}`}>
              {occ ? "OCCUPIED BAY" : "AVAILABLE BAY"}
            </span>
            <h3>Slot {space.slotNumber}</h3>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        {occ && (
          <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 8px" }}>
            <LicensePlate plate={space.occupiedByVehicleLicensePlate} size="lg" />
          </div>
        )}

        <div className="modal-details-grid">
          <div className="modal-detail-box">
            <small>FACILITY</small>
            <strong>{space.parkingLotName || "Default Facility"}</strong>
          </div>
          <div className="modal-detail-box">
            <small>WHEEL CATEGORY</small>
            <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <WheelCategoryIcon wheels={space.wheelCategory} size={15} />
              {meta.shortLabel}
            </strong>
          </div>
          <div className="modal-detail-box" style={{ gridColumn: "1 / -1" }}>
            <small>BAY IDENTIFIER</small>
            <strong style={{ fontFamily: "var(--font-mono)", fontSize: 11.5 }}>{space.id}</strong>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
          <button className="button button-secondary" onClick={onClose}>
            Close
          </button>
          {occ ? (
            <button
              className="button button-amber"
              disabled={busy}
              onClick={() => onRelease(space.occupiedByVehicleLicensePlate)}
            >
              <ArrowLeftRight size={16} />
              {busy ? "Releasing…" : "Release vehicle"}
            </button>
          ) : (
            <button
              className="button button-primary"
              onClick={() => onParkHere(space)}
            >
              <CarFront size={16} />
              Park a {meta.shortLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
