import "../farm-compact.css";
import "../upload-polish.css";
import "../green-portal.css";
import "../owner-navigation.css";
import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Menu, X, LogOut, Icon } from "./Icons";
import { useLanguage } from "../context/LanguageContext";
import { PlantationScopeProvider } from "../context/PlantationScope";
import { useAuth } from "../context/AuthContext";

const recordLinks = [
  ["/records", "All records"],
  ["/classifications", "Leaf analyses"],
  ["/observations", "Manual observations"],
  ["/activities", "Farm activities"],
  ["/harvests", "Harvest records"],
  ["/advisor", "Maintenance advisor"],
];
const ownerLinks = [["/", "Dashboard"], ["/caretakers-plantations", "Caretakers & plantations"], ["/records", "Plantation records"], ["/guidance", "Guidance"], ["/profile", "Account"]];
const isRecordPath = path => /^\/planting-batches(?:\/|$)/.test(path) || recordLinks.some(([url]) => path === url || path.startsWith(url + "/"));

export default function Layout() {
  const auth = useAuth();
  const { t } = useLanguage();
  const names = {
    Dashboard: "Dashboard",
    "Caretakers & plantations": "Mga tagapag-alaga at taniman",
    "Plantation records": "Mga tala ng taniman",
    Guidance: "Gabay",
    Account: "Account",
    "All records": "Lahat ng tala",
    "Leaf analyses": "Mga pagsusuri ng dahon",
    "Manual observations": "Mga obserbasyon",
    "Farm activities": "Mga gawain sa bukid",
    "Harvest records": "Mga tala ng ani",
    "Maintenance advisor": "Gabay sa pangangalaga",
  };
  const navName = (label) => t(label, names[label] || label);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 900px)").matches,
  );
  const [open, setOpen] = useState(
    () => !window.matchMedia("(max-width: 900px)").matches,
  );
  const [recordsOpen, setRecordsOpen] = useState(() => isRecordPath(location.pathname));
  const recordGroupRef = useRef(null);
  const [signingOut, setSigningOut] = useState(false);
  const toggleRef = useRef(null);
  const closeRef = useRef(null);
  const sidebarRef = useRef(null);
  const links = ownerLinks;
  const navIcons = ["chart-histogram", "seedling", "document", "book-alt", "user"];

  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const change = (event) => {
      setMobile(event.matches);
      setOpen(!event.matches);
    };
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    if (mobile) setOpen(false);
  }, [location.pathname, mobile]);

  useEffect(() => {
    if (!open) return;
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  useEffect(() => {
    if (!mobile || !open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (toggleRef.current?.isConnected) toggleRef.current.focus();
    };
  }, [mobile, open]);

  useEffect(() => {
    if (isRecordPath(location.pathname)) setRecordsOpen(true);
  }, [location.pathname]);
  useEffect(() => {
    if (open || mobile || !recordsOpen) return;
    const outside = event => {
      if (!recordGroupRef.current?.contains(event.target)) setRecordsOpen(false);
    };
    const escape = event => {
      if (event.key === "Escape") {
        setRecordsOpen(false);
        recordGroupRef.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, mobile, recordsOpen]);

  function active(path, isActive) {
    if (
      path === "/caretakers-plantations" &&
      /^\/(plantations|accounts)(\/|$)/.test(location.pathname)
    )
      return true;
    if (
      path === "/records" &&
      /^\/(classifications|observations|activities|harvests|advisor)(\/|$)/.test(
        location.pathname,
      )
    )
      return true;
    return isActive;
  }

  function trapFocus(event) {
    if (!mobile || !open || event.key !== "Tab") return;
    const elements = sidebarRef.current?.querySelectorAll(
      "a[href], button:not(:disabled)",
    );
    if (!elements?.length) return;
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await auth.logout();
    } catch {
      /* AuthProvider clears the local session even if the server is unavailable. */
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <div
      className={`app-shell document-theme gd-portal ${open ? "sidebar-expanded" : "sidebar-collapsed"}`}
    >
      {mobile && open && (
        <button
          className="gd-scrim"
          aria-label="Close navigation overlay"
          onClick={() => setOpen(false)}
        />
      )}
      <a className="skip-link" href="#main-content">{t("Skip to main content", "Lumaktaw sa pangunahing nilalaman")}</a>
      <aside
        id="app-sidebar"
        ref={sidebarRef}
        className="gd-sidebar"
        inert={mobile && !open ? true : undefined}
        role={mobile && open ? "dialog" : undefined}
        aria-modal={mobile && open ? true : undefined}
        aria-label="Farm navigation"
        onKeyDown={trapFocus}
      >
        <div className="gd-sidebar-heading">
          <button ref={!mobile ? toggleRef : undefined} className="gd-sidebar-toggle" aria-label={open ? "Collapse navigation" : "Expand navigation"} aria-expanded={open} aria-controls="app-sidebar" onClick={() => setOpen(value => !value)}><Menu size={21}/></button>
          <Link
            to="/"
            className="gd-brand"
            onClick={() => mobile && setOpen(false)}
          >
            GourDian AI
          </Link>
          <button
            ref={closeRef}
            className="gd-sidebar-close"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          >
            <X size={21} />
          </button>
        </div>
        <p className="gd-sidebar-subtitle">
          Owner workspace
        </p>
        <nav aria-label="Main navigation">
          {links.map(([path, title], index) => path === "/records" ? (
            <div className="gd-record-group" key={path} ref={recordGroupRef}>
              <button type="button" className={`gd-record-trigger ${isRecordPath(location.pathname) ? "active" : ""}`} aria-label={navName("Plantation records")} title={navName("Plantation records")} aria-expanded={recordsOpen} aria-controls="gd-record-submenu" onClick={() => setRecordsOpen(value => !value)}>
                <Icon name="document" size={20}/><span className="gd-nav-label">{navName("Plantation records")}</span><span className={`gd-record-chevron ${recordsOpen ? "is-open" : ""}`} aria-hidden="true"/>
              </button>
              <div id="gd-record-submenu" className="gd-record-submenu" hidden={!recordsOpen}>
                <span className="gd-flyout-heading">{navName("Plantation records")}</span>
                {recordLinks.map(([url, label]) => <NavLink key={url} to={url} end className={({isActive}) => isActive ? "active" : ""} onClick={() => { if (mobile) setOpen(false); if (!open) setRecordsOpen(false); }}><span className="gd-submenu-dot" aria-hidden="true"/><span>{navName(label)}</span></NavLink>)}
              </div>
            </div>
          ) : (
            <NavLink key={path} title={navName(title)} aria-label={navName(title)} to={path} end={path === "/"} className={({isActive}) => active(path, isActive) ? "active" : ""} onClick={() => mobile && setOpen(false)}>
              <Icon name={navIcons[index]} size={20}/><span className="gd-nav-label">{navName(title)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="gd-sidebar-bottom">
          <Link to="/profile" className="gd-sidebar-profile" aria-label="View owner account" onClick={() => mobile && setOpen(false)}>
            <span className="gd-avatar">{(auth.user?.name || auth.user?.attributes?.name || "Owner").slice(0, 1).toUpperCase()}</span>
            <span className="gd-profile-name"><strong>{auth.user?.name || auth.user?.attributes?.name || "Owner"}</strong><small>Owner account</small></span>
          </Link>
          <button className="gd-logout" aria-label="Log out" title="Log out" onClick={logout} disabled={signingOut}>
            <LogOut size={19} />
            <span className="gd-nav-label">{signingOut ? t("Logging out…", "Nagla-log out…") : t("Log out", "Mag-log out")}</span>
          </button>
        </div>
      </aside>
      <div className="gd-workspace" inert={mobile && open ? true : undefined}>
        <header className="gd-topbar">
          <div className="gd-topbar-left">
            <button
              ref={mobile ? toggleRef : undefined}
              className="gd-hamburger gd-mobile-toggle"
              aria-label={open ? "Hide navigation" : "Show navigation"}
              aria-expanded={open}
              aria-controls="app-sidebar"
              onClick={() => setOpen((value) => !value)}
            >
              <Menu size={23} />
            </button>
            <span className="gd-breadcrumb">
              {t("Overview", "Pangkalahatan")} <span className="gd-breadcrumb-divider">/</span> {navName(recordLinks.find(([path]) => location.pathname === path)?.[1] || links.find(([path]) => active(path, path === "/"? location.pathname === "/" : location.pathname.startsWith(path)))?.[1] || "Plantation records")}
            </span>
          </div>
          <div className="gd-topbar-actions">
            <Link className="gd-account-link" to="/profile"><Icon name="user" size={21}/>
              {auth.user?.name || auth.user?.attributes?.name || "Owner account"}
            </Link>
            <button
              className="gd-header-logout"
              onClick={logout}
              disabled={signingOut}
              aria-label="Log out of GourDian AI"
            >
              <LogOut size={17} />
              <span>{signingOut ? t("Logging out…", "Nagla-log out…") : t("Log out", "Mag-log out")}</span>
            </button>
          </div>
        </header>
        <main className="gd-content" id="main-content" tabIndex={-1}>
          <PlantationScopeProvider accountId={auth.user?.id} key={auth.user?.id}><Outlet /></PlantationScopeProvider>
          <footer className="gd-footer">GourDian AI | Owner web portal <span>Uicons by <a href="https://www.flaticon.com/uicons" target="_blank" rel="noreferrer">Flaticon</a></span></footer>
        </main>
      </div>
    </div>
  );
}