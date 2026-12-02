
import { useState } from "react";
import {
  CalendarDays,
  MapPin,
  Clock,
  ArrowUpRight,
  SlidersHorizontal,
  Search,
} from "lucide-react";

import Navbar from "../components/Navbar";

const eventsData = [
  {
    id: 1,
    title: "Zephyr 2026",
    category: "Technical",
    type: "College Fest",
    date: "18 Dec 2026",
    time: "10:00 AM",
    venue: "Main Campus",
    price: "Various Prices",
    description: "Our annual fest featuring exciting competitions and activities.",
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700",
    featured: true,
  },
  {
    id: 2,
    title: "Robotics Workshop",
    category: "Workshop",
    type: "Club Event",
    date: "12 Dec 2026",
    time: "11:00 AM",
    venue: "Innovation Lab",
    price: "₹150",
    description: "Learn robotics through practical, hands-on activities.",
    image:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=700",
  },
  {
    id: 3,
    title: "Annual Cultural Night",
    category: "Cultural",
    type: "Club Event",
    date: "20 Dec 2026",
    time: "6:00 PM",
    venue: "College Auditorium",
    price: "₹100",
    description: "An evening of music, dance and unforgettable performances.",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=700",
  },
  {
    id: 4,
    title: "Code Clash",
    category: "Competition",
    type: "Club Event",
    date: "22 Dec 2026",
    time: "9:00 AM",
    venue: "Computer Lab",
    price: "₹50",
    description: "Challenge your programming skills in this coding competition.",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=700",
  },
];

const categories = [
  "All Events",
  "Technical",
  "Cultural",
  "Workshop",
  "Competition",
];

const eventTypes = ["All", "College Fest", "Club Event"];

function Events() {
  const [activeCategory, setActiveCategory] = useState("All Events");
  const [activeType, setActiveType] = useState("All");

  const filteredEvents = eventsData.filter((event) => {
    const matchesCategory =
      activeCategory === "All Events" ||
      event.category === activeCategory;

    const matchesType =
      activeType === "All" || event.type === activeType;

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

        <div className="events-grid">
          {filteredEvents.map((event) => (
            <article className="event-card" key={event.id}>
              <div className="event-image">
                <img src={event.image} alt={event.title} />

                <span className="event-type-badge">
                  {event.type}
                </span>

                {event.featured && (
                  <span className="featured-badge">
                    FEATURED
                  </span>
                )}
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
                    {event.date}
                  </span>

                  <span>
                    <Clock size={15} />
                    {event.time}
                  </span>

                  <span>
                    <MapPin size={15} />
                    {event.venue}
                  </span>
                </div>

                <div className="event-card-footer">
                  <div className="event-price">
                    <small>ENTRY PRICE</small>
                    <strong>{event.price}</strong>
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
          ))}
        </div>

        {filteredEvents.length === 0 && (
          <div className="no-events">
            <Search size={30} />
            <h2>No events found</h2>
            <p>Try selecting another category or event type.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default Events;