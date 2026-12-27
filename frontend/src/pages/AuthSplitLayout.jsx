import WheelMechanismSvg from "../components/WheelMechanismSvg";
import { WheelSlotLogo } from "../components/VehicleIcons";

export default function AuthSplitLayout({ activeCategory = 4, kicker, title, subtitle, children }) {
  return (
    <div className="auth-shell">
      <section className="auth-visual" aria-hidden="false">
        <div className="auth-brand">
          <div className="auth-brand-mark">
            <WheelSlotLogo size={20} />
          </div>
          <div>
            <div className="auth-brand-name">Wheel<span>Slot</span></div>
            <div className="auth-brand-sub">PARKING OPERATIONS SYSTEM</div>
          </div>
        </div>

        <div className="auth-illustration-wrap">
          <WheelMechanismSvg activeCategory={activeCategory} dark />
        </div>

        <div className="auth-copy">
          <div className="auth-copy-kicker">WHEEL-INDEXED ARCHITECTURE</div>
          <h2>Precision bay allocation for modern parking decks.</h2>
          <p>
            Manage two-, three-, and four-wheeler zones with live slot reservations,
            role-based access control, and full session audit history.
          </p>
          <div className="auth-specs">
            <div><strong>3 ZONES</strong>2W / 3W / 4W</div>
            <div><strong>JWT + BCrypt</strong>ROLE-SCOPED API</div>
            <div><strong>POSTGRESQL</strong>TRANSACTIONAL</div>
          </div>
        </div>
      </section>

      <section className="auth-form-pane">
        <div className="auth-form-inner">
          <div className="auth-mobile-brand">
            <div className="auth-brand-mark">
              <WheelSlotLogo size={18} />
            </div>
            <div className="auth-brand-name" style={{ color: "var(--ink-900)" }}>
              Wheel<span>Slot</span>
            </div>
          </div>

          <div className="auth-form-kicker">{kicker}</div>
          <h1>{title}</h1>
          <p className="auth-form-lead">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
