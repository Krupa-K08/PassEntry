
import { useState, useEffect } from "react";
import {
  CalendarDays,
  MapPin,
  Clock,
  ArrowUpRight,
  SlidersHorizontal,
  Search,
} from "lucide-react";

import Navbar from "../components/Navbar";
import API from "../api/axios";

const categories = [
  "All Events",
  "Technical",
  "Cultural",
  "Workshop",
  "Competition",
];

const eventTypes = ["All", "College Fest", "Club Event"];

function Events() {
  const [eventsData, setEventsData] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All Events");
  const [activeType, setActiveType] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch events from the backend
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await API.get("/api/events");
        setEventsData(response.data.events);
      } catch (err) {
        console.error("Failed to fetch events:", err);
        setError("Unable to load events. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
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

  const filteredEvents = eventsData.filter((event) => {
    const category = event.category.toLowerCase();
    const matchesCategory =
      activeCategory === "All Events" ||
      category === activeCategory.toLowerCase();

    const type =
      event.organiserType === "college_team"
        ? "College Fest"
        : "Club Event";

    const matchesType =
      activeType === "All" || type === activeType;

    return matchesCategory && matchesType;
  });

  return (
    <div className="events-page">
      <Navbar />

      <main className="events-content">
        <div className="events-heading">
          <div>
            <span className="events-section-label">
              WHAT'S HAPPENING
            </span>
            <h1>Explore Events</h1>
            <p>Find something exciting happening on campus.</p>
          </div>

          <span className="events-count">
            {filteredEvents.length} EVENTS
          </span>
        </div>

        <div className="category-filters">
          {categories.map((category) => (
            <button
              key={category}
              className={
                activeCategory === category
                  ? "event-filter-btn active"
                  : "event-filter-btn"
              }
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="event-type-filters">
          <SlidersHorizontal size={17} />
          <span>Event Type:</span>

          {eventTypes.map((type) => (
            <button
              key={type}
              className={
                activeType === type
                  ? "event-type-btn active"
                  : "event-type-btn"
              }
              onClick={() => setActiveType(type)}
            >
              {type}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="no-events">
            <p>Loading events...</p>
          </div>
        ) : error ? (
          <div className="no-events">
            <p>{error}</p>
          </div>
        ) : (
          <>
            <div className="events-grid">
              {filteredEvents.map((event) => {
                const eventType =
                  event.organiserType === "college_team"
                    ? "College Fest"
                    : "Club Event";

                const price =
                  Number(event.ticketPrice) === 0
                    ? "Free"
                    : `₹${event.ticketPrice}`;

                return (
                  <article className="event-card" key={event._id}>
                    <div className="event-image">
                      <img
                        src={
                          event.posterUrl ||
                          "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700"
                        }
                        alt={event.title}
                      />

                      <span className="event-type-badge">
                        {eventType}
                      </span>
                    </div>

                    <div className="event-card-content">
                      <span className="event-card-category">
                        {event.category}
                      </span>

                      <h2>{event.title}</h2>

                      <p className="event-description">
                        {event.description}
                      </p>

                      <div className="event-details">
                        <span>
                          <CalendarDays size={15} />
                          {formatDate(event.eventDate)}
                        </span>

                        <span>
                          <Clock size={15} />
                          {formatTime(event.eventDate)}
                        </span>

                        <span>
                          <MapPin size={15} />
                          {event.venue}
                        </span>
                      </div>

                      <div className="event-card-footer">
                        <div className="event-price">
                          <small>ENTRY PRICE</small>
                          <strong>{price}</strong>
                        </div>

                        <button
                          className="event-register-btn"
                          onClick={() =>
                            alert(`Selected: ${event.title}`)
                          }
                        >
                          View Details
                          <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filteredEvents.length === 0 && (
              <div className="no-events">
                <Search size={30} />
                <h2>No events found</h2>
                <p>
                  Try selecting another category or event type.
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default Events;