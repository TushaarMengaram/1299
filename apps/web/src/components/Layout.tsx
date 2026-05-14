import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

function IconInbox() {
  return (
    <svg className="sidebar__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4.5l-4 3V9H6v3.5L2 9.5V5Zm2 0v2h12V5H6Zm12 6.5 2-1.5V19H4v-8.5L6 14v2h12v-2l2-1.5Z"
      />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg className="sidebar__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M11 5v6H5v2h6v6h2v-6h6v-2h-6V5h-2Z" />
    </svg>
  );
}

function IconHeadset() {
  return (
    <svg className="sidebar__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 3a7 7 0 0 0-7 7v1H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h3v-8a5 5 0 0 1 10 0v8h3a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2h-1v-1a7 7 0 0 0-7-7Zm-5 9a5 5 0 0 1 10 0v7H7v-7Z"
      />
    </svg>
  );
}

function navClass({ isActive }: { isActive: boolean }) {
  return "sidebar__link" + (isActive ? " sidebar__link--active" : "");
}

export function Layout() {
  const { user, logout } = useAuth();
  const isIt = user?.role === "it";

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar__brand">
          <div className="sidebar__logo">SD</div>
          <div>
            <div className="sidebar__title">SmartDesk</div>
            <div className="sidebar__subtitle">Internal helpdesk</div>
          </div>
        </div>

        <div className="sidebar__role" data-role={isIt ? "it" : "employee"}>
          <span className="sidebar__role-label">{isIt ? "IT support" : "Employee"}</span>
          <span className="sidebar__role-email" title={user?.email}>
            {user?.email}
          </span>
        </div>

        <nav className="sidebar__nav">
          <div className="sidebar__section-label">Workspace</div>
          <NavLink to="/" end className={navClass}>
            <IconInbox />
            <span>My tickets</span>
          </NavLink>
          <NavLink to="/tickets/new" className={navClass}>
            <IconPlus />
            <span>New ticket</span>
          </NavLink>

          {isIt && (
            <>
              <div className="sidebar__section-label sidebar__section-label--spaced">IT</div>
              <NavLink to="/it/tickets" className={navClass}>
                <IconHeadset />
                <span>IT queue</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar__footer">
          <button type="button" className="sidebar__logout" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <div className="app-main">
        <main className="app-main__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
