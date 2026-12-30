
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  CalendarDays,
  MapPin,
  Clock,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  QrCode,
} from "lucide-react";

import Navbar from "../components/Navbar";
import API from "../api/axios";
import "./MyTickets.css";

function MyTickets() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await API.get("/api/registrations/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setRegistrations(response.data.registrations || []);
    } catch (err) {
      console.error("My tickets error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your tickets. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <Navbar />

      <main className="my-tickets-page">
        <div className="my-tickets-container">

          <Link to="/events" className="tickets-back-link">
            <ArrowLeft size={17} />
            Back to Events
          </Link>

          <div className="tickets-heading">
            <div>
              <span className="tickets-eyebrow">
                YOUR PASSENTRY BOOKINGS
              </span>

              <h1>My Tickets</h1>

              <p>
                Your event bookings, all in one place.
                Keep your QR ticket ready when you arrive.
              </p>
            </div>

            <button
              className="tickets-refresh-button"
              onClick={fetchTickets}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="tickets-count">
            <Ticket size={18} />
            <span>
              {registrations.length}{" "}
              {registrations.length === 1 ? "Ticket" : "Tickets"}
            </span>
          </div>

          {loading ? (
            <div className="tickets-state">
              <div className="tickets-loader" />
              <p>Loading your tickets...</p>
            </div>
          ) : error ? (
            <div className="tickets-state tickets-error">
              <p>{error}</p>
              <button onClick={fetchTickets}>Try Again</button>
            </div>
          ) : registrations.length === 0 ? (
            <div className="tickets-empty">
              <div className="tickets-empty-icon">
                <Ticket size={35} />
              </div>

              <h2>No tickets yet</h2>

              <p>
                You haven't booked any events yet.
                Explore upcoming campus events and get your first pass!
              </p>

              <Link to="/events" className="tickets-explore-button">
                Explore Events
              </Link>
            </div>
          ) : (
            <div className="tickets-list">
              {registrations.map((registration) => {
                const event = registration.event;

                if (!event) return null;

                const isCheckedIn =
                  registration.status === "checked_in";

                return (
                  <article
                    className="ticket-card"
                    key={registration._id}
                  >
                    <div className="ticket-card-main">

                      <div className="ticket-card-heading">
                        <div>
                          <span className="ticket-category">
                            {event.category || "CAMPUS EVENT"}
                          </span>

                          <h2>{event.title}</h2>

                          {event.parentEvent?.title && (
                            <p className="ticket-parent-event">
                              Part of {event.parentEvent.title}
                            </p>
                          )}
                        </div>

                        <span
                          className={`ticket-status ${
                            isCheckedIn
                              ? "checked-in"
                              : "confirmed"
                          }`}
                        >
                          {isCheckedIn ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}

                          {isCheckedIn ? "Checked In" : "Confirmed"}
                        </span>
                      </div>

                      <div className="ticket-event-info">
                        <div>
                          <CalendarDays size={17} />
                          <span>{formatDate(event.eventDate)}</span>
                        </div>

                        <div>
                          <Clock size={17} />
                          <span>{formatTime(event.eventDate)}</span>
                        </div>

                        <div>
                          <MapPin size={17} />
                          <span>{event.venue || "Venue unavailable"}</span>
                        </div>
                      </div>

                      <div className="ticket-divider" />

                      <div className="ticket-booking-info">
                        <div>
                          <span>BOOKING ID</span>
                          <strong>{registration.bookingId}</strong>
                        </div>

                        <div>
                          <span>TICKET CODE</span>
                          <strong>{registration.ticketCode}</strong>
                        </div>

                        <div>
                          <span>AMOUNT PAID</span>
                          <strong>
                            ₹{Number(registration.amountPaid || 0).toFixed(2)}
                          </strong>
                        </div>
                      </div>

                      <div className="ticket-payment-info">
                        Payment:{" "}
                        <strong>
                          {registration.paymentStatus === "not_required"
                            ? "Free Registration"
                            : registration.paymentStatus === "paid"
                            ? "Paid"
                            : registration.paymentStatus}
                        </strong>
                      </div>
                    </div>

                    <div className="ticket-qr-section">
                      <div className="ticket-qr-heading">
                        <QrCode size={18} />
                        <span>YOUR ENTRY PASS</span>
                      </div>

                      {registration.qrCode ? (
                        <img
                          src={registration.qrCode}
                          alt={`QR ticket for ${event.title}`}
                          className="ticket-qr-image"
                        />
                      ) : (
                        <div className="ticket-qr-missing">
                          QR unavailable
                        </div>
                      )}

                      <p>Show this QR code at the event entrance.</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

        </div>
      </main>
    </>
  );
}

export default MyTickets;