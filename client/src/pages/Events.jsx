
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  "Sports",
  "Other",
];

const eventTypes = ["All", "College Fest", "Club Event"];

function Events() {
  const navigate = useNavigate();

  const [eventsData, setEventsData] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All Events");
  const [activeType, setActiveType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch published upcoming events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await API.get("/api/events");
        setEventsData(response.data.events || []);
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

  // Search and filter events
  const filteredEvents = eventsData.filter((event) => {
    const category = (event.category || "").toLowerCase();

    const matchesCategory =
      activeCategory === "All Events" ||
      category === activeCategory.toLowerCase();

    const type =
      event.organiserType === "college_team"
        ? "College Fest"
        : "Club Event";

    const matchesType =
      activeType === "All" || type === activeType;

    const searchText = searchQuery.toLowerCase().trim();

    const matchesSearch =
      !searchText ||
      [
        event.title,
        event.description,
        event.venue,
        event.organiserName,
        event.category,
      ]
        .filter(Boolean)
        .some((value) =>
          value.toLowerCase().includes(searchText)
        );

    return matchesCategory && matchesType && matchesSearch;
  });

  const handleViewDetails = (eventId) => {
    navigate(`/events/${eventId}`);
  };

  return (
    <div className="events-page">
      <Navbar />

      <main className="events-content">
        {/* Page Heading */}
        <div className="events-heading">
          <div>
            <span className="events-section-label">
              WHAT'S HAPPENING
            </span>

            <h1>Explore Events</h1>

            <p>
              Find something exciting happening on campus.
            </p>
          </div>

          <span className="events-count">
            {filteredEvents.length} EVENTS
          </span>
        </div>

        {/* Search */}
        <div className="events-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search events, venues, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Filters */}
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

        {/* Event Type Filters */}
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

        {/* Loading State */}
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
            {/* Events Grid */}
            <div className="events-grid">
              {filteredEvents.map((event) => {
                const eventType =
                  event.organiserType === "college_team"
                    ? "College Fest"
                    : "Club Event";

                const isMultiActivity =
                  event.structure === "multi_activity";

                const price =
                  Number(event.ticketPrice) === 0
                    ? "Free"
                    : `₹${event.ticketPrice}`;

                return (
                  <article
                    className="event-card"
                    key={event._id}
                  >
                    {/* Event Poster */}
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

                    {/* Event Information */}
                    <div className="event-card-content">
                      <span className="event-card-category">
                        {event.category}
                      </span>

                      <h2>{event.title}</h2>

                      <p className="event-description">
                        {event.description}
                      </p>

                      {/* Date, Time and Venue */}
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

                      {/* Price and Details Button */}
                      <div className="event-card-footer">
                        <div className="event-price">
                          <small>
                            {isMultiActivity
                              ? "EVENT FORMAT"
                              : "ENTRY PRICE"}
                          </small>

                          <strong>
                            {isMultiActivity
                              ? "Multiple Activities"
                              : price}
                          </strong>
                        </div>

                        <button
                          className="event-register-btn"
                          onClick={() =>
                            handleViewDetails(event._id)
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

            {/* Empty State */}
            {filteredEvents.length === 0 && (
              <div className="no-events">
                <Search size={30} />

                <h2>No events found</h2>

                <p>
                  Try another search or select a different category.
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