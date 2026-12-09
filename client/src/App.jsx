
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Events from "./pages/Events";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import SecretaryDashboard from "./pages/SecretaryDashboard";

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

        <Route
          path="/events"
          element={
            <RoleRoute requiredRole="student">
              <Events />
            </RoleRoute>
          }
        />

        <Route
          path="/secretary"
          element={
            <RoleRoute requiredRole="secretary">
              <SecretaryDashboard />
            </RoleRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <RoleRoute requiredRole="student">
              <Profile />
            </RoleRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;