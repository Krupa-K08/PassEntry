
import { Link, NavLink } from "react-router-dom";
import { Ticket, UserCircle, LogOut } from "lucide-react";

function Navbar({ user = null, onLogout }) {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <Ticket size={25} />
        <span>PassEntry</span>
      </Link>

      <div className="nav-links">
        <NavLink to="/" end>
          Home
        </NavLink>

        {user && (
          <NavLink to="/events">
            Events
          </NavLink>
        )}

        {user ? (
          <>
            <Link to="/profile" className="navbar-profile">
              <UserCircle size={22} />
              <span>{user.name || "My Profile"}</span>
            </Link>

            <button
              type="button"
              className="nav-logout"
              onClick={onLogout}
            >
              <LogOut size={16} />
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-login">
              Login
            </Link>

            <Link to="/register" className="nav-button">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
