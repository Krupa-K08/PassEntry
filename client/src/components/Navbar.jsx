
import { Link, NavLink } from "react-router-dom";
import { Ticket, UserCircle } from "lucide-react";

function Navbar({ user = null }) {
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

        <NavLink to="/events">
          Events
        </NavLink>

        {user ? (
          <div className="navbar-profile">
            <UserCircle size={22} />
            <span>{user.name || "My Profile"}</span>
          </div>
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