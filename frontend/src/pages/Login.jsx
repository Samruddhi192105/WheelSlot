import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, LogIn, Shield, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthSplitLayout from "./AuthSplitLayout";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [roleMode, setRoleMode] = useState("USER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const destination = location.state?.from?.pathname || "/";
  const isAdminMode = roleMode === "ADMIN";

  function switchRole(next) {
    setRoleMode(next);
    setError("");
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password, roleMode);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in. Check your credentials.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthSplitLayout
      activeCategory={isAdminMode ? 4 : 2}
      kicker={isAdminMode ? "Administrator Console" : "Driver Portal"}
      title={isAdminMode ? "Admin Sign In" : "User Sign In"}
      subtitle={
        isAdminMode
          ? "Sign in with an administrator account to manage facilities, bays, reservations, and users."
          : "Sign in to view available slots, register vehicles, and manage your parking sessions."
      }
    >
      {/* Role Selector */}
      <div
        className="seg-tabs"
        role="tablist"
        aria-label="Select sign-in role"
        style={{ width: "100%", marginBottom: 20, display: "grid", gridTemplateColumns: "1fr 1fr" }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isAdminMode}
          className={`seg-tab ${!isAdminMode ? "active" : ""}`}
          style={{ justifyContent: "center", height: 40, fontWeight: 600 }}
          onClick={() => switchRole("USER")}
        >
          <User size={15} /> User
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isAdminMode}
          className={`seg-tab ${isAdminMode ? "active" : ""}`}
          style={{
            justifyContent: "center",
            height: 40,
            fontWeight: 600,
            background: isAdminMode ? "var(--orange)" : undefined,
            color: isAdminMode ? "#fff" : undefined
          }}
          onClick={() => switchRole("ADMIN")}
        >
          <Shield size={15} /> Admin
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }} role="alert">
          <AlertCircle size={16} style={{ flex: "none" }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={submit} className="auth-form" noValidate>
        <div className="field">
          <label htmlFor="login-email">{isAdminMode ? "Admin Email" : "Email Address"}</label>
          <input
            id="login-email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder={isAdminMode ? "admin@wheelslot.com" : "name@company.com"}
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <div className="password-wrap">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="input"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(s => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          className={`btn btn-lg ${isAdminMode ? "btn-dark" : "btn-primary"}`}
          disabled={busy}
          style={{ marginTop: 4 }}
        >
          <LogIn size={16} />
          {busy ? "Verifying…" : isAdminMode ? "Sign in as Admin" : "Sign in as User"}
        </button>
      </form>

      <div className="auth-switch">
        {isAdminMode ? (
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Admin accounts are assigned by a system administrator.
          </span>
        ) : (
          <>
            <span>Need a driver account?</span>
            <Link to="/register">Create account →</Link>
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
}
