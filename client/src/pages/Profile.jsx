
import { useState } from "react";
import { UserCircle, GraduationCap, Pencil, Save, X } from "lucide-react";
import Navbar from "../components/Navbar";
import "./Profile.css";

function Profile() {
  const [isEditing, setIsEditing] = useState(false);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    rollNumber: "",
    academicYear: "",
    branch: "",
  });

  const [passwords, setPasswords] = useState({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

const [passwordMessage, setPasswordMessage] = useState("");

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    setIsEditing(false);
  };

  return (
    <>
      <Navbar />

      <main className="profile-page">
        <div className="profile-container">

          <div className="profile-heading">
            <p className="profile-eyebrow">STUDENT ACCOUNT</p>
            <h1>My Profile</h1>
            <p>Manage your personal and academic information.</p>
          </div>

          <section className="profile-banner">
            <div className="profile-avatar">
              <UserCircle size={55} />
            </div>

            <div className="profile-banner-info">
              <h2>{profile.name || "Student Name"}</h2>
              <p>{profile.email || "College Email Address"}</p>
            </div>

            <span className="profile-status">STUDENT</span>
          </section>

          <form onSubmit={handleSave}>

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
                    onClick={() => setIsEditing(true)}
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
                  />
                </div>

                <div className="profile-field">
                  <label>College Email</label>
                  <input
                    name="email"
                    type="email"
                    value={profile.email}
                    onChange={handleChange}
                    placeholder="Your college email"
                    disabled
                  />
                </div>
              </div>
            </section>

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
                  />
                </div>

                <div className="profile-field">
                  <label>Academic Year</label>
                  <select
                    name="academicYear"
                    value={profile.academicYear}
                    onChange={handleChange}
                    disabled={!isEditing}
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
                  <input
                    name="branch"
                    value={profile.branch}
                    onChange={handleChange}
                    placeholder="Your programme"
                    disabled={!isEditing}
                  />
                </div>
              </div>
            </section>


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
    onClick={() => {
      if (!passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword) {
        setPasswordMessage("Please fill in all password fields.");
      } else if (passwords.newPassword.length < 8) {
        setPasswordMessage("New password must contain at least 8 characters.");
      } else if (passwords.newPassword !== passwords.confirmPassword) {
        setPasswordMessage("New passwords do not match.");
      } else {
        setPasswordMessage("Password change will be available once authentication is connected.");
      }
    }}
  >
    Update Password
  </button>

  {passwordMessage && (
    <p style={{ color: "#E6A36B", marginTop: "12px", fontSize: "13px" }}>
      {passwordMessage}
    </p>
  )}
</section>


            {isEditing && (
              <div className="profile-actions">
                <button
                  type="button"
                  className="profile-cancel-btn"
                  onClick={() => setIsEditing(false)}
                >
                  <X size={16} />
                  Cancel
                </button>

                <button type="submit" className="profile-save-btn">
                  <Save size={16} />
                  Save Changes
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