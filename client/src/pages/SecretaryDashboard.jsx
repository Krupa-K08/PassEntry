
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  CalendarDays,
  MapPin,
  Pencil,
  Send,
  XCircle,
  RefreshCw,
  ClipboardList,
} from "lucide-react";

import Navbar from "../components/Navbar";

const API_URL = "http://localhost:5000/api/events";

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
  parentEvent: "",
  status: "draft",
};

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  background: "#191919",
  color: "#F5F1EB",
  border: "1px solid #49382B",
  borderRadius: "8px",
  fontFamily: "inherit",
  fontSize: "13px",
  outline: "none",
};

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
  const [form, setForm] = useState(emptyForm);

  const token = localStorage.getItem("token");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login", { replace: true });
  };

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/manage`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch events.");
      }

      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (event) => {
    const localDate = new Date(event.eventDate);
    const dateValue = new Date(
      localDate.getTime() - localDate.getTimezoneOffset() * 60000
    )
      .toISOString()
      .slice(0, 16);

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
      parentEvent: event.parentEvent || "",
      status: event.status || "draft",
    });

    setMessage("");
    setError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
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

    if (!Number.isFinite(Number(form.ticketPrice)) || Number(form.ticketPrice) < 0) {
      setError("Enter a valid ticket price.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      eventDate: form.eventDate,
      venue: form.venue.trim(),
      ticketPrice: Number(form.ticketPrice),
      capacity: Number(form.capacity),
      posterUrl: form.posterUrl.trim(),
      category: form.category,
      organiserType: form.organiserType,
      organiserName: form.organiserName.trim(),
      structure: form.structure,
      parentEvent: form.parentEvent.trim() || null,
      ...(!editingId && { status: form.status }),
    };

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.errors?.join(", ") ||
          "Unable to save the event."
        );
      }

      setMessage(data.message || "Event saved successfully.");
      closeForm();
      await loadEvents();
    } catch (err) {
      setError(err.message || "Unable to save event.");
    } finally {
      setSaving(false);
    }
  };

  const performAction = async (eventId, action) => {
    const actionLabel = action === "publish" ? "publish" : "cancel";

    if (
      action === "cancel" &&
      !window.confirm("Are you sure you want to cancel this event?")
    ) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/${eventId}/${action}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Unable to ${actionLabel} event.`);
      }

      setMessage(data.message || `Event ${actionLabel} action successful.`);
      await loadEvents();
    } catch (err) {
      setError(err.message || `Unable to ${actionLabel} event.`);
    }
  };

  const publishedCount = events.filter((event) => event.status === "published").length;
  const draftCount = events.filter((event) => event.status === "draft").length;
  const cancelledCount = events.filter((event) => event.status === "cancelled").length;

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

          <div className="secretary-stat-card">
            <XCircle />
            <div>
              <span>Cancelled</span>
              <strong>{cancelledCount}</strong>
            </div>
          </div>
        </section>

        {showForm && (
          <section className="secretary-form-card">
            <div className="secretary-form-heading">
              <div>
                <p className="secretary-eyebrow">
                  {editingId ? "UPDATE EVENT" : "NEW EVENT"}
                </p>
                <h2>{editingId ? "Edit Event" : "Create an Event"}</h2>
              </div>

              <button className="secretary-icon-btn" onClick={closeForm} type="button">
                <XCircle size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="secretary-form-grid">
                <label>
                  Event Title *
                  <input
                    style={inputStyle}
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Venue *
                  <input
                    style={inputStyle}
                    name="venue"
                    value={form.venue}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className="secretary-full-width">
                  Description *
                  <textarea
                    style={{ ...inputStyle, minHeight: "100px", resize: "vertical" }}
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Event Date & Time *
                  <input
                    style={inputStyle}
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
                    style={inputStyle}
                    name="organiserName"
                    value={form.organiserName}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Ticket Price (₹) *
                  <input
                    style={inputStyle}
                    type="number"
                    min="0"
                    step="0.01"
                    name="ticketPrice"
                    value={form.ticketPrice}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Registration Capacity *
                  <input
                    style={inputStyle}
                    type="number"
                    min="1"
                    step="1"
                    name="capacity"
                    value={form.capacity}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Category *
                  <select style={inputStyle} name="category" value={form.category} onChange={updateField}>
                    <option value="technical">Technical</option>
                    <option value="cultural">Cultural</option>
                    <option value="workshop">Workshop</option>
                    <option value="sports">Sports</option>
                    <option value="other">Other</option>
                  </select>
                </label>

                <label>
                  Organiser Type *
                  <select style={inputStyle} name="organiserType" value={form.organiserType} onChange={updateField}>
                    <option value="college_team">College Team</option>
                    <option value="club">Club</option>
                  </select>
                </label>

                <label>
                  Event Structure *
                  <select style={inputStyle} name="structure" value={form.structure} onChange={updateField}>
                    <option value="standalone">Standalone Event</option>
                    <option value="multi_activity">Multi-activity Parent Event</option>
                  </select>
                </label>

                <label>
                  Parent Event ID (optional)
                  <input
                    style={inputStyle}
                    name="parentEvent"
                    value={form.parentEvent}
                    onChange={updateField}
                    placeholder="Only for an activity under a parent event"
                  />
                </label>

                <label className="secretary-full-width">
                  Poster Image URL (optional)
                  <input
                    style={inputStyle}
                    type="url"
                    name="posterUrl"
                    value={form.posterUrl}
                    onChange={updateField}
                    placeholder="https://..."
                  />
                </label>

                {!editingId && (
                  <label>
                    Initial Status
                    <select style={inputStyle} name="status" value={form.status} onChange={updateField}>
                      <option value="draft">Save as Draft</option>
                      <option value="published">Publish Immediately</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="secretary-form-actions">
                <button type="button" className="secretary-secondary-btn" onClick={closeForm}>
                  Cancel
                </button>

                <button type="submit" className="secretary-primary-btn" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Event"}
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

          {loading ? (
            <p className="secretary-empty">Loading events...</p>
          ) : events.length === 0 ? (
            <div className="secretary-empty">
              <CalendarDays size={35} />
              <h3>No events yet</h3>
              <p>Create your first event to get started.</p>
            </div>
          ) : (
            <div className="secretary-events-grid">
              {events.map((event) => (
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
                        {event.category}
                      </span>
                    </div>

                    <h3>{event.title}</h3>
                    <p className="secretary-event-description">
                      {event.description}
                    </p>

                    <div className="secretary-event-meta">
                      <span><CalendarDays size={14} /> {formatDate(event.eventDate)}</span>
                      <span><MapPin size={14} /> {event.venue}</span>
                    </div>

                    <div className="secretary-event-capacity">
                      <span>Registrations</span>
                      <strong>
                        {event.registeredCount || 0} / {event.capacity}
                      </strong>
                    </div>

                    <div className="secretary-event-actions">
                      {event.status !== "cancelled" && (
                        <button
                          className="secretary-secondary-btn"
                          onClick={() => openEditForm(event)}
                        >
                          <Pencil size={14} /> Edit
                        </button>
                      )}

                      {event.status === "draft" && (
                        <button
                          className="secretary-primary-btn"
                          onClick={() => performAction(event._id, "publish")}
                        >
                          <Send size={14} /> Publish
                        </button>
                      )}

                      {event.status !== "cancelled" && (
                        <button
                          className="secretary-cancel-btn"
                          onClick={() => performAction(event._id, "cancel")}
                        >
                          Cancel
                        </button>
                      )}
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
