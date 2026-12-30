import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Ticket,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import Navbar from "../components/Navbar";
import API from "../api/axios";
import "./EventDetails.css";

// Load Razorpay Checkout when a paid booking is attempted
const loadRazorpay = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  // Authentication header
  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return {
      Authorization: `Bearer ${token}`,
    };
  };

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await API.get(`/api/events/${id}`);

        setEvent(response.data.event || null);
      } catch (err) {
        console.error("Failed to fetch event details:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load event details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatPrice = (price) => {
    return Number(price) === 0 ? "Free" : `₹${price}`;
  };

  // Get the selected event/activity ID
  const getSelectedEventId = () => {
    return isMultiActivity
      ? selectedActivity?._id
      : event?._id;
  };

  // Register for a free event
  const registerFreeEvent = async (eventId) => {
    const response = await API.post(
      "/api/registrations/free",
      { eventId },
      { headers: getAuthHeaders() }
    );

    setBooking(response.data.registration);

    return response.data.registration;
  };

  // Create Razorpay order and open checkout
  const registerPaidEvent = async (eventId) => {
    const scriptLoaded = await loadRazorpay();

    if (!scriptLoaded) {
      throw new Error(
        "Unable to load Razorpay Checkout. Please check your internet connection."
      );
    }

    const orderResponse = await API.post(
      "/api/registrations/create-order",
      { eventId },
      { headers: getAuthHeaders() }
    );

    const { order, key } = orderResponse.data;

    if (!order || !key) {
      throw new Error("Unable to create Razorpay payment order.");
    }

    return new Promise((resolve, reject) => {
      const options = {
        key,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "PassEntry",
        description: event.title,
        order_id: order.id,

        theme: {
          color: "#C47A45",
        },

        handler: async (paymentResponse) => {
          try {
            // Verify payment on the backend
            const verificationResponse = await API.post(
              "/api/registrations/verify-payment",
              paymentResponse,
              { headers: getAuthHeaders() }
            );

            const confirmedBooking =
              verificationResponse.data.registration;

            setBooking(confirmedBooking);
            resolve(confirmedBooking);
          } catch (err) {
            console.error("Payment verification error:", err);

            reject(
              new Error(
                err.response?.data?.message ||
                  "Payment verification failed. Please contact the event secretary before retrying."
              )
            );
          }
        },

        modal: {
          ondismiss: () => {
            reject(new Error("Payment window closed. You can try again."));
          },
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", (response) => {
        reject(
          new Error(
            response.error?.description ||
              "Payment failed. Please try again."
          )
        );
      });

      checkout.open();
    });
  };

  // Main Continue button
  const handleContinue = async () => {
    if (!event || processing) return;

    if (isMultiActivity && !selectedActivity) {
      setError("Please select an activity first.");
      return;
    }

    const eventId = getSelectedEventId();

    if (!eventId) {
      setError("Please select a valid event or activity.");
      return;
    }

    try {
      setProcessing(true);
      setError("");

      const selectedPrice = Number(
        isMultiActivity
          ? selectedActivity.ticketPrice
          : event.ticketPrice
      );

      if (selectedPrice === 0) {
        await registerFreeEvent(eventId);
      } else {
        await registerPaidEvent(eventId);
      }
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  const isMultiActivity = event?.structure === "multi_activity";

  return (
    <div className="event-details-page">
      <Navbar />

      <main className="event-details-container">
        <button
          className="event-back-btn"
          onClick={() => navigate("/events")}
        >
          <ArrowLeft size={17} />
          Back to Events
        </button>

        {loading ? (
          <div className="event-details-state">
            <p>Loading event details...</p>
          </div>
        ) : error && !event ? (
          <div className="event-details-state">
            <h2>Event unavailable</h2>
            <p>{error}</p>

            <button
              className="event-primary-btn"
              onClick={() => navigate("/events")}
            >
              Explore Other Events
            </button>
          </div>
        ) : event ? (
          <>
            {/* Booking Confirmation */}
            {booking && (
              <section
                className="event-selection-summary"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: "18px",
                  padding: "35px 20px",
                }}
              >
                <CheckCircle2
                  size={48}
                  color="#C47A45"
                />

                <h2>Registration Confirmed!</h2>

                <p>
                  Your PassEntry ticket has been generated successfully.
                </p>

                {booking.bookingId && (
                  <p>
                    <strong>Booking ID:</strong> {booking.bookingId}
                  </p>
                )}

                {booking.ticketCode && (
                  <p>
                    <strong>Ticket Code:</strong> {booking.ticketCode}
                  </p>
                )}

                {booking.qrCode && (
                  <div>
                    <img
                      src={booking.qrCode}
                      alt="Your event ticket QR code"
                      style={{
                        width: "220px",
                        maxWidth: "100%",
                        background: "#fff",
                        padding: "12px",
                        borderRadius: "10px",
                      }}
                    />
                    <p>Show this QR code at the event entrance.</p>
                  </div>
                )}

                <button
                  className="event-primary-btn"
                  onClick={() => navigate("/events")}
                >
                  Explore More Events
                </button>
              </section>
            )}

            {/* Event Hero */}
            <section className="event-details-hero">
              <div className="event-details-poster">
                <img
                  src={
                    event.posterUrl ||
                    "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200"
                  }
                  alt={event.title}
                />
              </div>

              <div className="event-details-intro">
                <span className="event-details-eyebrow">
                  {event.category} EVENT
                </span>

                <h1>{event.title}</h1>

                <p>{event.description}</p>

                <div className="event-details-organiser">
                  Organised by <strong>{event.organiserName}</strong>
                </div>

                <div className="event-details-meta">
                  <div>
                    <CalendarDays size={18} />
                    <span>{formatDate(event.eventDate)}</span>
                  </div>

                  <div>
                    <Clock size={18} />
                    <span>{formatTime(event.eventDate)}</span>
                  </div>

                  <div>
                    <MapPin size={18} />
                    <span>{event.venue}</span>
                  </div>

                  <div>
                    <Users size={18} />
                    <span>{event.capacity} seats per event/activity</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Activity Selection */}
            {isMultiActivity ? (
              <section className="event-activities-section">
                <div className="event-activities-heading">
                  <div>
                    <span className="event-details-eyebrow">
                      FIND YOUR EXPERIENCE
                    </span>

                    <h2>Choose Your Activity</h2>

                    <p>
                      This event has multiple activities.
                      Select the one you'd like to participate in.
                    </p>
                  </div>

                  <span className="event-activity-count">
                    {event.activities?.length || 0} ACTIVITIES
                  </span>
                </div>

                {event.activities?.length > 0 ? (
                  <div className="event-activities-grid">
                    {event.activities.map((activity) => {
                      const isSelected =
                        selectedActivity?._id === activity._id;

                      return (
                        <article
                          key={activity._id}
                          className={
                            isSelected
                              ? "event-activity-card selected"
                              : "event-activity-card"
                          }
                          onClick={() =>
                            setSelectedActivity(activity)
                          }
                        >
                          <div className="activity-card-top">
                            <span className="activity-icon">
                              <Ticket size={20} />
                            </span>

                            {isSelected && (
                              <CheckCircle2
                                size={21}
                                className="activity-selected-icon"
                              />
                            )}
                          </div>

                          <h3>{activity.title}</h3>

                          <p className="activity-organiser">
                            Organised by {activity.organiserName}
                          </p>

                          <div className="activity-card-bottom">
                            <div>
                              <small>TICKET PRICE</small>
                              <strong>
                                {formatPrice(activity.ticketPrice)}
                              </strong>
                            </div>

                            <span>
                              {activity.registeredCount || 0}/
                              {activity.capacity} registered
                            </span>
                          </div>

                          <button
                            type="button"
                            className={
                              isSelected
                                ? "activity-select-btn selected"
                                : "activity-select-btn"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedActivity(activity);
                            }}
                          >
                            {isSelected ? "Selected" : "Select Activity"}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="event-details-state">
                    <p>No activities are currently available.</p>
                  </div>
                )}
              </section>
            ) : (
              <section className="standalone-event-section">
                <div>
                  <span className="event-details-eyebrow">
                    YOUR ENTRY
                  </span>

                  <h2>Event Entry</h2>

                  <p>
                    This is a standalone event. Your ticket will
                    provide entry to this event.
                  </p>
                </div>

                <div className="standalone-price">
                  <small>TICKET PRICE</small>
                  <strong>{formatPrice(event.ticketPrice)}</strong>
                </div>
              </section>
            )}

            {/* Registration Error */}
            {error && (
              <div
                className="event-details-state"
                style={{ color: "#E6A36B" }}
              >
                {error}
              </div>
            )}

            {/* Selection Summary */}
            {!booking && (
              <section className="event-selection-summary">
                <div>
                  <span className="event-details-eyebrow">
                    YOUR SELECTION
                  </span>

                  <h3>
                    {isMultiActivity
                      ? selectedActivity?.title || "No activity selected"
                      : event.title}
                  </h3>

                  <p>
                    {isMultiActivity
                      ? selectedActivity
                        ? `Organised by ${selectedActivity.organiserName}`
                        : "Choose an activity above to continue."
                      : "Standalone event entry"}
                  </p>
                </div>

                <div className="event-summary-action">
                  <strong>
                    {isMultiActivity
                      ? selectedActivity
                        ? formatPrice(selectedActivity.ticketPrice)
                        : "—"
                      : formatPrice(event.ticketPrice)}
                  </strong>

                  <button
                    className="event-primary-btn"
                    onClick={handleContinue}
                    disabled={
                      processing ||
                      (isMultiActivity && !selectedActivity) ||
                      (isMultiActivity && !event.activities?.length)
                    }
                  >
                    {processing
                      ? "Processing..."
                      : "Continue"}

                    {!processing && <ArrowRight size={17} />}
                  </button>
                </div>
              </section>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}

export default EventDetails;