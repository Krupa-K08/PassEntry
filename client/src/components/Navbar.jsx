
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Ticket, UserCircle, LogOut } from "lucide-react";

function Navbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("student")) || null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");

    setUser(null);
    navigate("/login", { replace: true });
  };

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

        {user && user.role === "student" && (
          <NavLink to="/events">
            Events
          </NavLink>
        )}

        {user && user.role === "secretary" && (
          <NavLink to="/secretary">
            Dashboard
          </NavLink>
        )}

        {user ? (
          <>
            {user.role === "student" && (
              <Link to="/profile" className="navbar-profile">
                <UserCircle size={22} />
                <span>Profile</span>
              </Link>
            )}

            <button
              type="button"
              className="nav-logout"
              onClick={handleLogout}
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
