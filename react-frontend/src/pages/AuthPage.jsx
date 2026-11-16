import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { ErrorBox, Loading } from "../components/UI";
import { message } from "../services/api";

/** Owner sign-in only. Caretaker registration and fieldwork use the mobile app. */
export default function AuthPage() {
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (auth.loading) return <Loading label="Checking your session…" />;
  if (auth.user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await auth.login({ email: email.trim(), password });
    } catch (err) {
      setError(err.response ? message(err) : err.message || message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="owner-signin">
      <section className="signin-card" aria-labelledby="signin-title">
        <header className="signin-brand">
          <p>GourDian AI</p>
          <span>Owner web portal</span>
        </header>
        <div className="signin-intro">
          <h1 id="signin-title">Sign in</h1>
          <p>Access plantation records and farm analytics.</p>
        </div>
        <ErrorBox>{error}</ErrorBox>
        <form onSubmit={submit} aria-busy={busy}>
          <div className="signin-field">
            <label htmlFor="owner-email">Email address</label>
            <input id="owner-email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={150} placeholder="owner@example.com" value={email} onChange={event => setEmail(event.target.value)} readOnly={busy} />
          </div>
          <div className="signin-field">
            <label htmlFor="owner-password">Password</label>
            <div className="signin-password">
              <input id="owner-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required placeholder="Enter your password" value={password} onChange={event => setPassword(event.target.value)} readOnly={busy} />
              <button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button>
            </div>
          </div>
          <button className="signin-submit" disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="signin-mobile-note">Caretakers use the GourDian Android app.</p>
      </section>
      <footer className="signin-footer">GourDian AI · Plantation management <span>Uicons by <a href="https://www.flaticon.com/uicons" target="_blank" rel="noreferrer">Flaticon</a></span></footer>
    </main>
  );
}
