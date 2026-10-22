import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import Logo from "./Logo";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/translate", label: "Translate" },
  { to: "/about", label: "About" },
];

const outlineButton =
  "rounded-lg border border-white/40 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-white/10";
const goldButton =
  "rounded-lg bg-gold px-4 py-1.5 text-sm font-bold text-primary transition hover:opacity-90";

export default function Navbar() {
  const { user, logOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => setMobileOpen(false), [pathname]);

  const links = user ? [...LINKS, { to: "/history", label: "History" }] : LINKS;

  const handleLogout = async () => {
    await logOut();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 bg-primary shadow-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="BridgeSpeak home">
            <Logo className="h-8 w-auto" />
            <span className="font-display text-xl font-bold tracking-tight text-white">
              BridgeSpeak
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `border-b-2 pb-1 font-display text-sm font-medium text-white transition-opacity hover:opacity-80 ${
                    isActive ? "border-gold" : "border-transparent"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                  <span className="font-display text-sm font-semibold text-white">
                    {user.username ? `@${user.username}` : user.name}
                  </span>
                </div>
                <button onClick={handleLogout} className={outlineButton}>
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={outlineButton}>
                  Log In
                </Link>
                <Link to="/signup" className={goldButton}>
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            className="p-2 text-white md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="flex flex-col gap-3 bg-primary-dark px-4 pb-4 md:hidden">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className="border-b border-white/10 py-2 text-left text-base font-medium text-white"
            >
              {l.label}
            </NavLink>
          ))}
          {user ? (
            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                <span className="font-display text-sm font-semibold text-white">
                  {user.username ? `@${user.username}` : user.name}
                </span>
              </div>
              <button onClick={handleLogout} className="text-sm font-medium text-blue-200 hover:text-white">
                Log Out
              </button>
            </div>
          ) : (
            <div className="flex gap-3 pt-2">
              <Link to="/login" className={outlineButton}>
                Log In
              </Link>
              <Link to="/signup" className={goldButton}>
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
