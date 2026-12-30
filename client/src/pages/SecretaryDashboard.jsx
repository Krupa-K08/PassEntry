import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QrCode } from "lucide-react";
import EventAttendance from "../components/EventAttendance";
import {
  Plus,
  CalendarDays,
  MapPin,
  Pencil,
  Send,
  XCircle,
  RefreshCw,
  ClipboardList,
  Trash2,
  Search,
  Minus,
} from "lucide-react";

import Navbar from "../components/Navbar";
import API from "../api/axios";

const emptyForm = {
  title: "",
  description: "",
  eventDate: "",
  venue: "",
  ticketPrice: "0",
  capacity: "",
  posterUrl: "",
  category: "technical",
  organiserType: "college_team",
  organiserName: "",
  structure: "standalone",
  activities: [],
};

const emptyActivity = () => ({
  name: "",
  ticketPrice: "0",
  organiserName: "",
});

const styles = `
.secretary-page {
  min-height: 100vh;
  background: #151515;
  color: #F5F1EB;
  font-family: 'DM Sans', sans-serif;
}
.secretary-content {
  max-width: 1450px;
  margin: auto;
  padding: 48px 5% 80px;
}
.secretary-heading, .secretary-events-heading, .secretary-form-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}
.secretary-heading { margin-bottom: 32px; }
.secretary-eyebrow {
  color: #E6A36B;
  font-size: 11px;
  letter-spacing: 2px;
  font-weight: 700;
  margin: 0 0 9px;
}
.secretary-heading h1 {
  font-size: clamp(26px, 4vw, 36px);
  margin: 0 0 8px;
}
.secretary-heading p:last-child {
  color: #B5ADA5;
  margin: 0;
  font-size: 14px;
}
.secretary-primary-btn, .secretary-secondary-btn,
.secretary-cancel-btn, .secretary-refresh-btn,
.secretary-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 8px;
  padding: 11px 15px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: .2s ease;
}
.secretary-primary-btn {
  background: #C47A45;
  border: 1px solid #C47A45;
  color: #151515;
}
.secretary-primary-btn:hover { background: #E6A36B; }
.secretary-secondary-btn, .secretary-refresh-btn {
  background: #242424;
  color: #F5F1EB;
  border: 1px solid #49382B;
}
.secretary-secondary-btn:hover, .secretary-refresh-btn:hover {
  border-color: #C47A45;
}
.secretary-cancel-btn {
  background: transparent;
  color: #E58B80;
  border: 1px solid #75423C;
}
.secretary-cancel-btn:hover { background: #38201E; }
.secretary-primary-btn:disabled { opacity: .55; cursor: not-allowed; }
.secretary-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 34px;
}
.secretary-stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
  background: #242424;
  border: 1px solid #382D25;
  border-radius: 12px;
  padding: 21px;
}
.secretary-stat-card > svg { color: #E6A36B; width: 23px; height: 23px; }
.secretary-stat-card span {
  display: block;
  color: #B5ADA5;
  font-size: 12px;
  margin-bottom: 5px;
}
.secretary-stat-card strong { font-size: 24px; }
.secretary-alert {
  padding: 13px 16px;
  border-radius: 8px;
  margin: 0 0 20px;
  font-size: 13px;
}
.secretary-alert.error { background: #38201E; color: #F2B4AA; border: 1px solid #75423C; }
.secretary-alert.success { background: #1E3026; color: #B9E0C5; border: 1px solid #355A40; }
.secretary-form-card {
  background: #202020;
  border: 1px solid #49382B;
  border-radius: 14px;
  padding: 26px;
  margin-bottom: 38px;
}
.secretary-form-heading { margin-bottom: 24px; }
.secretary-form-heading h2, .secretary-events-heading h2 {
  margin: 0;
  font-size: 22px;
}
.secretary-icon-btn {
  background: transparent;
  color: #B5ADA5;
  border: 0;
  padding: 7px;
}
.secretary-icon-btn:hover { color: #E6A36B; }
.secretary-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 19px;
}
.secretary-form-grid label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #D9D0C7;
  font-size: 12px;
  font-weight: 600;
}
.secretary-full-width { grid-column: 1 / -1; }
.secretary-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  background: #191919;
  color: #F5F1EB;
  border: 1px solid #49382B;
  border-radius: 8px;
  font: inherit;
  font-size: 13px;
  outline: none;
}
.secretary-input:focus { border-color: #C47A45; }
.secretary-input::placeholder { color: #817970; }
.secretary-input option { background: #191919; }
.secretary-activity-panel {
  grid-column: 1 / -1;
  padding: 19px;
  background: #191919;
  border: 1px solid #49382B;
  border-radius: 10px;
  min-width: 0;
}
.secretary-activity-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.secretary-activity-heading h3 { margin: 0; font-size: 15px; }
.secretary-activity-row {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(100px, .7fr) minmax(0, 1fr) 38px;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}
.secretary-activity-note {
  color: #B5ADA5;
  font-size: 11px;
  margin: 12px 0 0;
  line-height: 1.6;
}
.secretary-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 25px;
}
.secretary-events-section { margin-top: 20px; }
.secretary-events-heading { margin-bottom: 20px; }
.secretary-tools {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}
.secretary-search {
  position: relative;
  flex: 1;
}
.secretary-search svg {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: #B5ADA5;
}
.secretary-search input { padding-left: 40px; }

/* FOUR CARDS ON DESKTOP */
.secretary-events-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  width: 100%;
  align-items: stretch;
}
.secretary-event-card {
  min-width: 0;
  background: #242424;
  border: 1px solid #382D25;
  border-radius: 12px;
  overflow: hidden;
}
.secretary-event-image, .secretary-event-placeholder {
  width: 100%;
  height: 175px;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #191919;
  color: #C47A45;
}
.secretary-event-body { padding: 16px; }
.secretary-event-topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.secretary-status {
  border-radius: 20px;
  padding: 5px 10px;
  font-size: 10px;
  text-transform: capitalize;
  font-weight: 700;
}
.secretary-status.draft { background: #3A3025; color: #E6A36B; }
.secretary-status.published { background: #20372A; color: #9BD4AC; }
.secretary-status.cancelled { background: #38201E; color: #F2B4AA; }
.secretary-category { color: #B5ADA5; font-size: 11px; text-transform: capitalize; }
.secretary-event-body h3 { margin: 0 0 8px; font-size: 17px; overflow-wrap: anywhere; }
.secretary-event-description {
  color: #B5ADA5;
  font-size: 12px;
  line-height: 1.6;
  margin: 0 0 15px;
}
.secretary-event-meta {
  display: grid;
  gap: 9px;
  color: #D0C6BD;
  font-size: 12px;
  margin-bottom: 17px;
}
.secretary-event-meta span { display: flex; align-items: center; gap: 8px; }
.secretary-event-meta svg { color: #E6A36B; flex-shrink: 0; }
.secretary-event-capacity {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  color: #B5ADA5;
  font-size: 12px;
  border-top: 1px solid #40352D;
  padding-top: 14px;
}
.secretary-event-capacity strong { color: #F5F1EB; }
.secretary-activities-list {
  margin-top: 15px;
  border-top: 1px solid #40352D;
  padding-top: 13px;
}
.secretary-activities-list h4 {
  margin: 0 0 10px;
  font-size: 12px;
  color: #E6A36B;
}
.secretary-activity-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: #D0C6BD;
  font-size: 12px;
  padding: 7px 0;
  border-bottom: 1px solid #38302A;
}
.secretary-activity-item:last-child { border-bottom: 0; }
.secretary-activity-item > div {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.secretary-activity-item small {
  color: #B5ADA5;
  font-size: 10px;
}
.secretary-activity-item > span:last-child {
  color: #E6A36B;
  white-space: nowrap;
}
.secretary-event-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 18px;
}
.secretary-event-actions button {
  padding: 8px 9px;
  font-size: 10px;
}
.secretary-empty {
  text-align: center;
  padding: 55px 20px;
  color: #B5ADA5;
  background: #202020;
  border: 1px dashed #49382B;
  border-radius: 12px;
}
.secretary-empty svg { color: #C47A45; }
.secretary-empty h3 { color: #F5F1EB; margin-bottom: 7px; }
.secretary-empty p { font-size: 13px; }

/* TABLET: TWO CARDS */
@media (max-width: 1050px) {
  .secretary-events-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .secretary-content {
    padding-left: 4%;
    padding-right: 4%;
  }
}

/* MOBILE: ONE CARD */
@media (max-width: 600px) {
  .secretary-content { padding: 32px 5% 60px; }
  .secretary-heading { align-items: flex-start; flex-direction: column; }
  .secretary-stats { grid-template-columns: 1fr 1fr; }
  .secretary-events-grid { grid-template-columns: minmax(0, 1fr); }
  .secretary-form-grid { grid-template-columns: 1fr; }
  .secretary-full-width, .secretary-activity-panel { grid-column: auto; }
  .secretary-activity-row {
    grid-template-columns: minmax(0, 1fr) 100px 34px;
  }
  .secretary-activity-row input:nth-child(3) {
    grid-column: 1 / 3;
  }
  .secretary-activity-row button {
    grid-column: 3;
    grid-row: 1 / 3;
  }
  .secretary-form-card { padding: 18px; }
  .secretary-stats { gap: 10px; }
  .secretary-stat-card { padding: 15px; }
  .secretary-events-heading { align-items: flex-start; }
  .secretary-tools { flex-direction: column; }
}
`;

function SecretaryDashboard() {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("student")) || null;
    } catch {
      return null;
    }
  });

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [attendanceEvent, setAttendanceEvent] = useState(null);
  
  const authConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  });

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login", { replace: true });
  };

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/api/events/manage", authConfig());
      setEvents(response.data.events || []);
    } catch (err) {
      const status = err.response?.status;

      if (status === 401 || status === 403) {
        setError("Your session is invalid or expired. Please log in again.");
      } else {
        setError(err.response?.data?.message || "Unable to load events.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const updateActivity = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      activities: previous.activities.map((activity, i) =>
        i === index ? { ...activity, [field]: value } : activity
      ),
    }));
  };

  const addActivity = () => {
    setForm((previous) => ({
      ...previous,
      activities: [...previous.activities, emptyActivity()],
    }));
  };

  const removeActivity = (index) => {
    setForm((previous) => ({
      ...previous,
      activities: previous.activities.filter((_, i) => i !== index),
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      activities: [],
    });
    setError("");
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEditForm = (event) => {
    const localDate = new Date(event.eventDate);
    const dateValue = new Date(
      localDate.getTime() - localDate.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);

    setEditingId(event._id);
    setForm({
      title: event.title || "",
      description: event.description || "",
      eventDate: dateValue,
      venue: event.venue || "",
      ticketPrice: String(event.ticketPrice ?? 0),
      capacity: String(event.capacity ?? ""),
      posterUrl: event.posterUrl || "",
      category: event.category || "technical",
      organiserType: event.organiserType || "college_team",
      organiserName: event.organiserName || "",
      structure: event.structure || "standalone",
      activities: (event.activities || []).map((activity) => ({
        _id: activity._id,
        name: activity.title || "",
        ticketPrice: String(activity.ticketPrice ?? 0),
        organiserName: activity.organiserName || "",
      })),
    });

    setError("");
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm, activities: [] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!form.eventDate || new Date(form.eventDate) <= new Date()) {
      setError("Please select a future event date and time.");
      return;
    }

    if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1) {
      setError("Capacity must be a positive whole number.");
      return;
    }

    if (
      form.structure === "standalone" &&
      (!Number.isFinite(Number(form.ticketPrice)) || Number(form.ticketPrice) < 0)
    ) {
      setError("Enter a valid ticket price.");
      return;
    }

    if (form.structure === "multi_activity") {
      if (form.activities.length === 0) {
        setError("Please add at least one activity.");
        return;
      }

      if (
        form.activities.some(
          (activity) =>
            !activity.name.trim() ||
            !activity.organiserName.trim() ||
            !Number.isFinite(Number(activity.ticketPrice)) ||
            Number(activity.ticketPrice) < 0
        )
      ) {
        setError(
          "Enter an activity name, organising department/club and valid ticket price for every activity."
        );
        return;
      }
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      eventDate: form.eventDate,
      venue: form.venue.trim(),
      ticketPrice:
        form.structure === "multi_activity"
          ? 0
          : Number(form.ticketPrice),
      capacity: Number(form.capacity),
      posterUrl: form.posterUrl.trim(),
      category: form.category,
      organiserType: form.organiserType,
      organiserName: form.organiserName.trim(),
      structure: form.structure,
      ...(form.structure === "multi_activity" && {
        activities: form.activities.map((activity) => ({
          ...(activity._id && { _id: activity._id }),
          name: activity.name.trim(),
          ticketPrice: Number(activity.ticketPrice),
          organiserName: activity.organiserName.trim(),
        })),
      }),
    };

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = editingId
        ? await API.put(`/api/events/${editingId}`, payload, authConfig())
        : await API.post("/api/events", payload, authConfig());

      setMessage(response.data.message || "Event saved successfully.");
      closeForm();
      await loadEvents();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.errors?.join(", ") ||
        "Unable to save the event."
      );
    } finally {
      setSaving(false);
    }
  };

  const performAction = async (eventId, action) => {
    const event = events.find((item) => item._id === eventId);

    if (action === "cancel") {
      const confirmed = window.confirm(
        `Permanently delete "${event?.title || "this event"}" and all its activities? This cannot be undone.`
      );

      if (!confirmed) return;
    }

    setError("");
    setMessage("");

    try {
      const response = await API.patch(
        `/api/events/${eventId}/${action}`,
        {},
        authConfig()
      );

      setMessage(response.data.message || "Action completed successfully.");
      await loadEvents();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to complete this action.");
    }
  };

  const publishedCount = events.filter(
    (event) => event.status === "published"
  ).length;

  const draftCount = events.filter(
    (event) => event.status === "draft"
  ).length;

  const filteredEvents = events.filter((event) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      event.title?.toLowerCase().includes(searchText) ||
      event.organiserName?.toLowerCase().includes(searchText) ||
      (event.activities || []).some(
        (activity) =>
          activity.title?.toLowerCase().includes(searchText) ||
          activity.organiserName?.toLowerCase().includes(searchText)
      );

    const matchesStatus =
      statusFilter === "all" || event.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <div className="secretary-page">
      <style>{styles}</style>
      <Navbar user={user} onLogout={logout} />

      <main className="secretary-content">
        <div className="secretary-heading">
          <div>
            <p className="secretary-eyebrow">PASSENTRY MANAGEMENT</p>
            <h1>Secretary Dashboard</h1>
            <p>Manage your college events from one place.</p>
          </div>

          <button className="secretary-primary-btn" onClick={openCreateForm}>
            <Plus size={17} />
            Create Event
          </button>
        </div>

        {error && <div className="secretary-alert error">{error}</div>}
        {message && <div className="secretary-alert success">{message}</div>}

        <section className="secretary-stats">
          <div className="secretary-stat-card">
            <ClipboardList />
            <div>
              <span>Total Events</span>
              <strong>{events.length}</strong>
            </div>
          </div>

          <div className="secretary-stat-card">
            <Send />
            <div>
              <span>Published</span>
              <strong>{publishedCount}</strong>
            </div>
          </div>

          <div className="secretary-stat-card">
            <Pencil />
            <div>
              <span>Drafts</span>
              <strong>{draftCount}</strong>
            </div>
          </div>
        </section>

          {attendanceEvent && (
          <EventAttendance
            event={attendanceEvent}
            onClose={() => setAttendanceEvent(null)}
          />
        )}

        {showForm && (
          <section className="secretary-form-card">
            <div className="secretary-form-heading">
              <div>
                <p className="secretary-eyebrow">
                  {editingId ? "UPDATE EVENT" : "NEW EVENT"}
                </p>
                <h2>{editingId ? "Edit Event" : "Create an Event"}</h2>
              </div>

              <button
                className="secretary-icon-btn"
                onClick={closeForm}
                type="button"
                aria-label="Close form"
              >
                <XCircle size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="secretary-form-grid">
                <label>
                  Event Title *
                  <input
                    className="secretary-input"
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Venue *
                  <input
                    className="secretary-input"
                    name="venue"
                    value={form.venue}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className="secretary-full-width">
                  Description *
                  <textarea
                    className="secretary-input"
                    style={{ minHeight: 95, resize: "vertical" }}
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Event Date & Time *
                  <input
                    className="secretary-input"
                    type="datetime-local"
                    name="eventDate"
                    value={form.eventDate}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Organiser Name *
                  <input
                    className="secretary-input"
                    name="organiserName"
                    value={form.organiserName}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Category *
                  <select
                    className="secretary-input"
                    name="category"
                    value={form.category}
                    onChange={updateField}
                  >
                    <option value="technical">Technical</option>
                    <option value="cultural">Cultural</option>
                    <option value="workshop">Workshop</option>
                    <option value="sports">Sports</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Organiser Type *
                  <select
                    className="secretary-input"
                    name="organiserType"
                    value={form.organiserType}
                    onChange={updateField}
                  >
                    <option value="college_team">College Team</option>
                    <option value="club">Club</option>
                  </select>
                </label>

                <label>
                  Event Structure *
                  <select
                    className="secretary-input"
                    name="structure"
                    value={form.structure}
                    onChange={(e) => {
                      const value = e.target.value;

                      setForm((previous) => ({
                        ...previous,
                        structure: value,
                        activities:
                          value === "multi_activity"
                            ? previous.activities.length
                              ? previous.activities
                              : [emptyActivity()]
                            : [],
                      }));
                    }}
                  >
                    <option value="standalone">Standalone Event</option>
                    <option value="multi_activity">Multi-activity Event</option>
                  </select>
                </label>

                {form.structure === "standalone" ? (
                  <label>
                    Ticket Price (₹) *
                    <input
                      className="secretary-input"
                      type="number"
                      min="0"
                      step="0.01"
                      name="ticketPrice"
                      value={form.ticketPrice}
                      onChange={updateField}
                      required
                    />
                  </label>
                ) : (
                  <div className="secretary-activity-panel">
                    <div className="secretary-activity-heading">
                      <h3>Activities & Ticket Prices</h3>

                      <button
                        type="button"
                        className="secretary-secondary-btn"
                        onClick={addActivity}
                      >
                        <Plus size={14} /> Add Activity
                      </button>
                    </div>

                    {form.activities.map((activity, index) => (
                      <div
                        className="secretary-activity-row"
                        key={activity._id || index}
                      >
                        <input
                          className="secretary-input"
                          placeholder={`Activity ${index + 1} name`}
                          value={activity.name}
                          onChange={(e) =>
                            updateActivity(index, "name", e.target.value)
                          }
                          required
                        />

                        <input
                          className="secretary-input"
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Price (₹)"
                          value={activity.ticketPrice}
                          onChange={(e) =>
                            updateActivity(index, "ticketPrice", e.target.value)
                          }
                          required
                        />

                        <input
                          className="secretary-input"
                          placeholder="Department / Club"
                          value={activity.organiserName}
                          onChange={(e) =>
                            updateActivity(index, "organiserName", e.target.value)
                          }
                          required
                        />

                        <button
                          type="button"
                          className="secretary-icon-btn"
                          onClick={() => removeActivity(index)}
                          aria-label={`Remove activity ${index + 1}`}
                          title="Remove activity"
                        >
                          <Minus size={18} />
                        </button>
                      </div>
                    ))}

                    <p className="secretary-activity-note">
                      All activities share the main event's date, venue and
                      registration capacity. Each activity has its own name,
                      ticket price and organising department or club.
                    </p>
                  </div>
                )}

                <label>
                  Registration Capacity *
                  <input
                    className="secretary-input"
                    type="number"
                    min="1"
                    step="1"
                    name="capacity"
                    value={form.capacity}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className="secretary-full-width">
                  Poster Image URL (optional)
                  <input
                    className="secretary-input"
                    type="url"
                    name="posterUrl"
                    value={form.posterUrl}
                    onChange={updateField}
                    placeholder="https://..."
                  />
                </label>
              </div>

              <div className="secretary-form-actions">
                <button
                  type="button"
                  className="secretary-secondary-btn"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="secretary-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Event"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="secretary-events-section">
          
          <div className="secretary-events-heading">
            <div>
              <p className="secretary-eyebrow">EVENT MANAGEMENT</p>
              <h2>All Events</h2>
            </div>

            <button className="secretary-refresh-btn" onClick={loadEvents}>
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>

          <div className="secretary-tools">
            <div className="secretary-search">
              <Search size={16} />
              <input
                className="secretary-input"
                placeholder="Search events or organisers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="secretary-input"
              style={{ maxWidth: 165 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Events</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
            </select>
          </div>

          {loading ? (
            <p className="secretary-empty">Loading events...</p>
          ) : filteredEvents.length === 0 ? (
            <div className="secretary-empty">
              <CalendarDays size={35} />
              <h3>{events.length ? "No matching events" : "No events yet"}</h3>
              <p>
                {events.length
                  ? "Try another search or filter."
                  : "Create your first event to get started."}
              </p>
            </div>
          ) : (
            <div className="secretary-events-grid">
              {filteredEvents.map((event) => (
                <article className="secretary-event-card" key={event._id}>
                  {event.posterUrl ? (
                    <img
                      className="secretary-event-image"
                      src={event.posterUrl}
                      alt={event.title}
                    />
                  ) : (
                    <div className="secretary-event-placeholder">
                      <CalendarDays size={35} />
                    </div>
                  )}

                  <div className="secretary-event-body">
                    <div className="secretary-event-topline">
                      <span className={`secretary-status ${event.status}`}>
                        {event.status}
                      </span>

                      <span className="secretary-category">
                        {event.structure === "multi_activity"
                          ? "Multi-activity"
                          : event.category}
                      </span>
                    </div>

                    <h3>{event.title}</h3>

                    <p className="secretary-event-description">
                      {event.description}
                    </p>

                    <div className="secretary-event-meta">
                      <span>
                        <CalendarDays size={14} />
                        {formatDate(event.eventDate)}
                      </span>

                      <span>
                        <MapPin size={14} />
                        {event.venue}
                      </span>
                    </div>

                    {event.structure === "multi_activity" ? (
                      <div className="secretary-activities-list">
                        <h4>Activities ({event.activities?.length || 0})</h4>

                        {(event.activities || []).map((activity) => (
                          <div
                            className="secretary-activity-item"
                            key={activity._id}
                          >
                            <div>
                              <span>{activity.title}</span>
                              {activity.organiserName && (
                                <small>{activity.organiserName}</small>
                              )}
                            </div>

                            <span>₹{activity.ticketPrice}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="secretary-event-capacity">
                        <span>Ticket Price</span>
                        <strong>₹{event.ticketPrice}</strong>
                      </div>
                    )}

                    <div
                      className="secretary-event-capacity"
                      style={{ marginTop: 13 }}
                    >
                      <span>Registration Capacity</span>
                      <strong>{event.capacity}</strong>
                    </div>

                    <div className="secretary-event-actions">
                      {event.status === "published" && (
                       <button
                        type="button"
                        className="secretary-secondary-btn"
                        onClick={() => setAttendanceEvent(event)}
                       >
                      <QrCode size={14} />
                      Attendance
                      </button>
                    )}
                      <button
                        className="secretary-secondary-btn"
                        onClick={() => openEditForm(event)}
                      >
                        <Pencil size={14} /> Edit
                      </button>

                      {event.status === "draft" && (
                        <button
                          className="secretary-primary-btn"
                          onClick={() => performAction(event._id, "publish")}
                        >
                          <Send size={14} /> Publish
                        </button>
                      )}

                      <button
                        className="secretary-cancel-btn"
                        onClick={() => performAction(event._id, "cancel")}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default SecretaryDashboard;