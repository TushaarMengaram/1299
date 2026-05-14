import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api";

type LoginAudience = "employee" | "it";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [audience, setAudience] = useState<LoginAudience>("employee");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="layout" style={{ maxWidth: 440 }}>
      <h1 style={{ marginBottom: "0.35rem" }}>Log in</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        One sign-in for everyone. Pick who you are so we can show the right guidance — the same email and password fields are used for both.
      </p>

      <div className="card stack" style={{ marginTop: "1rem" }}>
        <div className="auth-segment" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={audience === "employee"}
            className={"auth-segment__btn" + (audience === "employee" ? " auth-segment__btn--active" : "")}
            onClick={() => setAudience("employee")}
          >
            Employee
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={audience === "it"}
            className={"auth-segment__btn" + (audience === "it" ? " auth-segment__btn--active" : "")}
            onClick={() => setAudience("it")}
          >
            IT support
          </button>
        </div>

        {audience === "employee" ? (
          <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
            New here? Register below. Returning users: enter your work email and password.
          </p>
        ) : (
          <p className="muted" style={{ margin: 0, fontSize: "0.88rem" }}>
            IT accounts are <strong>not</strong> created on the Register page. Use the email and password issued by your administrator (for local demos, run{" "}
            <code className="auth-inline-code">npm run seed:it</code> and use the values from <code className="auth-inline-code">apps/api/.env</code>).
          </p>
        )}

        <form className="stack" onSubmit={onSubmit} style={{ marginTop: "0.25rem" }}>
          <div className="field">
            <label htmlFor="email">{audience === "it" ? "IT email" : "Email"}</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <div className="error">{error}</div>}
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? "Signing in…" : audience === "it" ? "Sign in as IT" : "Sign in"}
          </button>
        </form>
      </div>

      {audience === "employee" ? (
        <p style={{ marginTop: "1rem" }}>
          <Link to="/register">Create an employee account</Link>
        </p>
      ) : (
        <p className="muted" style={{ marginTop: "1rem", fontSize: "0.88rem" }}>
          Need an IT login? Ask whoever runs SmartDesk in your org — they can create your user in the database or share the seeded IT credentials for demos.
        </p>
      )}
    </div>
  );
}
