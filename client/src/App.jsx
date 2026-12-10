
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Events from "./pages/Events";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import SecretaryDashboard from "./pages/SecretaryDashboard";

// Checks whether the user is logged in and has the correct role
function RoleRoute({ requiredRole, children }) {
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("student");

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    return <Navigate to="/login" replace />;
  }

  if (user.role !== requiredRole) {
    return (
      <Navigate
        to={user.role === "secretary" ? "/secretary" : "/events"}
        replace
      />
    );
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        {/* Only students can access Events */}
        <Route
          path="/events"
          element={
            <RoleRoute requiredRole="student">
              <Events />
            </RoleRoute>
          }
        />

        {/* Only secretaries can access Secretary Dashboard */}
        <Route
          path="/secretary"
          element={
            <RoleRoute requiredRole="secretary">
              <SecretaryDashboard />
            </RoleRoute>
          }
        />

        {/* Both students and secretaries can access Profile */}
        <Route
          path="/profile"
          element={
            <ProfileRoute />
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

// Profile is accessible to either logged-in role
function ProfileRoute() {
  const token = localStorage.getItem("token");
  const student = localStorage.getItem("student");

  if (!token || !student) {
    return <Navigate to="/login" replace />;
  }

  return <Profile />;
}

export default App;