
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserCircle,
  GraduationCap,
  Pencil,
  Save,
  X,
} from "lucide-react";

import Navbar from "../components/Navbar";
import "./Profile.css";

const API_URL = "http://localhost:5000/api";

const programmes = [
  "B.E. Computer Engineering",
  "B.E. Information Technology",
  "B.E. Electronics & Tele-Communication",
  "B.E. Electronics and Computer Science",
  "B.E. Mechanical Engineering",
  "B.E. Civil Engineering",
  "B.E. Computer Science and Engineering (Cyber Security)",
  "B.E. Mechanical and Mechatronics Engineering (Additive Manufacturing)",
  "B.Tech – Artificial Intelligence & Machine Learning",
  "B.Tech – Artificial Intelligence & Data Science",
  "BBA",
];

const emptyProfile = {
  name: "",
  email: "",
  rollNumber: "",
  academicYear: "",
  branch: "",
};

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("student")) || null;
  } catch {
    return null;
  }
}

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(getStoredUser);
  const [profile, setProfile] = useState(emptyProfile);
  const [savedProfile, setSavedProfile] = useState(emptyProfile);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordMessageType, setPasswordMessageType] = useState("");

  const token = localStorage.getItem("token");

  // FETCH PROFILE FROM BACKEND
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${API_URL}/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            localStorage.removeItem("student");
            navigate("/login", { replace: true });
            return;
          }

          throw new Error(data.message || "Unable to fetch profile.");
        }

        const studentData = {
          name: data.student.name || "",
          email: data.student.email || "",
          rollNumber: data.student.rollNumber || "",
          academicYear: data.student.academicYear || "",
          branch: data.student.branch || "",
        };

        setProfile(studentData);
        setSavedProfile(studentData);
        setUser(data.student);

        // Keep the navbar and stored login details updated.
        localStorage.setItem("student", JSON.stringify(data.student));
      } catch (error) {
        setMessage(error.message || "Unable to connect to the server.");
        setMessageType("error");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate, token]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login", { replace: true });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SAVE PROFILE CHANGES
  const handleSave = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profile.name.trim(),
          rollNumber: profile.rollNumber.trim(),
          academicYear: profile.academicYear,
          branch: profile.branch,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile.");
      }

      const updatedProfile = {
        name: data.student.name || "",
        email: data.student.email || "",
        rollNumber: data.student.rollNumber || "",
        academicYear: data.student.academicYear || "",
        branch: data.student.branch || "",
      };

      setProfile(updatedProfile);
      setSavedProfile(updatedProfile);
      setUser(data.student);

      localStorage.setItem("student", JSON.stringify(data.student));

      setIsEditing(false);
      setMessage(data.message || "Profile updated successfully!");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Unable to update profile.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setProfile(savedProfile);
    setIsEditing(false);
    setMessage("");
  };

  // CHANGE PASSWORD
  const handlePasswordChange = async () => {
    if (passwordLoading) return;

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwords;

    setPasswordMessage("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage("Please fill in all password fields.");
      setPasswordMessageType("error");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordMessage("New password must contain at least 8 characters.");
      setPasswordMessageType("error");
      return;
    }

    if (!/[A-Z]/.test(newPassword) ||
        !/[a-z]/.test(newPassword) ||
        !/[0-9]/.test(newPassword)) {
      setPasswordMessage(
        "Password must contain uppercase, lowercase and a number."
      );
      setPasswordMessageType("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage("New passwords do not match.");
      setPasswordMessageType("error");
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/profile/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change password.");
      }

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setPasswordMessage(data.message || "Password changed successfully!");
      setPasswordMessageType("success");
    } catch (error) {
      setPasswordMessage(error.message || "Unable to change password.");
      setPasswordMessageType("error");
    } finally {
      setPasswordLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar user={user} onLogout={handleLogout} />
        <main className="profile-page">
          <div className="profile-container">
            <p>Loading your profile...</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />

      <main className="profile-page">
        <div className="profile-container">

          <div className="profile-heading">
            <p className="profile-eyebrow">
  {user?.role === "secretary" ? "SECRETARY ACCOUNT" : "STUDENT ACCOUNT"}
</p>
            <h1>My Profile</h1>
            <p>Manage your personal and academic information.</p>
          </div>

          {message && (
            <p
              style={{
                color: messageType === "success" ? "#8BCB91" : "#FF8585",
                marginBottom: "18px",
                fontSize: "14px",
              }}
            >
              {message}
            </p>
          )}

          <section className="profile-banner">
            <div className="profile-avatar">
              <UserCircle size={55} />
            </div>

            <div className="profile-banner-info">
              <h2>{profile.name || "Student Name"}</h2>
              <p>{profile.email || "College Email Address"}</p>
            </div>

            <span className="profile-status">
  {user?.role === "secretary" ? "SECRETARY" : "STUDENT"}
</span>
          </section>

          <form onSubmit={handleSave}>

            {/* PERSONAL INFORMATION */}
            <section className="profile-section">
              <div className="profile-section-heading">
                <div>
                  <UserCircle size={21} />
                  <h3>Personal Information</h3>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    className="profile-edit-btn"
                    onClick={() => {
                      setIsEditing(true);
                      setMessage("");
                    }}
                  >
                    <Pencil size={15} />
                    Edit Profile
                  </button>
                )}
              </div>

              <div className="profile-fields">
                <div className="profile-field">
                  <label>Full Name</label>
                  <input
                    name="name"
                    value={profile.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    disabled={!isEditing}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label>College Email</label>
                  <input
                    name="email"
                    type="email"
                    value={profile.email}
                    disabled
                  />
                </div>
              </div>
            </section>

            {/* ACADEMIC INFORMATION */}
            <section className="profile-section">
              <div className="profile-section-heading">
                <div>
                  <GraduationCap size={22} />
                  <h3>Academic Information</h3>
                </div>
              </div>

              <div className="profile-fields">
                <div className="profile-field">
                  <label>Roll Number</label>
                  <input
                    name="rollNumber"
                    value={profile.rollNumber}
                    onChange={handleChange}
                    placeholder="Enter your roll number"
                    disabled={!isEditing}
                    required
                  />
                </div>

                <div className="profile-field">
                  <label>Academic Year</label>
                  <select
                    name="academicYear"
                    value={profile.academicYear}
                    onChange={handleChange}
                    disabled={!isEditing}
                    required
                  >
                    <option value="">Select academic year</option>
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>

                <div className="profile-field full-width">
                  <label>Programme / Department</label>
                  <select
                    name="branch"
                    value={profile.branch}
                    onChange={handleChange}
                    disabled={!isEditing}
                    required
                  >
                    <option value="">Select programme</option>
                    {programmes.map((programme) => (
                      <option key={programme} value={programme}>
                        {programme}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* SECURITY AND PASSWORD */}
            <section className="profile-section">
              <div className="profile-section-heading">
                <div>
                  <UserCircle size={21} />
                  <h3>Security & Password</h3>
                </div>
              </div>

              <div className="profile-fields">
                <div className="profile-field full-width">
                  <label>Current Password</label>
                  <input
                    type="password"
                    placeholder="Enter your current password"
                    value={passwords.currentPassword}
                    onChange={(e) =>
                      setPasswords({
                        ...passwords,
                        currentPassword: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="profile-field">
                  <label>New Password</label>
                  <input
                    type="password"
                    placeholder="Enter new password"
                    value={passwords.newPassword}
                    onChange={(e) =>
                      setPasswords({
                        ...passwords,
                        newPassword: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="profile-field">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={passwords.confirmPassword}
                    onChange={(e) =>
                      setPasswords({
                        ...passwords,
                        confirmPassword: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <button
                type="button"
                className="profile-save-btn"
                style={{ marginTop: "22px" }}
                onClick={handlePasswordChange}
                disabled={passwordLoading}
              >
                {passwordLoading ? "Updating..." : "Update Password"}
              </button>

              {passwordMessage && (
                <p
                  style={{
                    color: passwordMessageType === "success"
                      ? "#8BCB91"
                      : "#FF8585",
                    marginTop: "12px",
                    fontSize: "13px",
                  }}
                >
                  {passwordMessage}
                </p>
              )}
            </section>

            {/* PROFILE ACTIONS AT THE VERY BOTTOM */}
            {isEditing && (
              <div className="profile-actions">
                <button
                  type="button"
                  className="profile-cancel-btn"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X size={16} />
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-save-btn"
                  disabled={saving}
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}

          </form>
        </div>
      </main>
    </>
  );
}

export default Profile;
