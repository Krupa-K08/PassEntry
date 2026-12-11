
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

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const handleContinue = () => {
    if (event.structure === "multi_activity" && !selectedActivity) {
      return;
    }

    // Registration functionality will be connected in Day 3.
    alert(
      event.structure === "multi_activity"
        ? `Selected activity: ${selectedActivity.title}. Registration will be connected next!`
        : `Selected event: ${event.title}. Registration will be connected next!`
    );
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
        ) : error ? (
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

            {/* Selection Summary */}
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
                    (isMultiActivity && !selectedActivity) ||
                    (isMultiActivity && !event.activities?.length)
                  }
                >
                  Continue
                  <ArrowRight size={17} />
                </button>
              </div>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}

export default EventDetails;