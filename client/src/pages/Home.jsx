import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Ticket,
  ShieldCheck,
  MapPin,
  Clock,
  Search,
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import API from "../api/axios";

function Home() {
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchUpcomingEvents = async () => {
      try {
        setLoadingEvents(true);
        setEventsError("");

        const response = await API.get("/api/events");

        if (!isMounted) return;

        const events = response.data.events || [];

        // Show only the next three upcoming events.
        const sortedEvents = [...events]
          .filter(
            (event) =>
              event.eventDate &&
              new Date(event.eventDate).getTime() >= Date.now()
          )
          .sort(
            (a, b) =>
              new Date(a.eventDate) - new Date(b.eventDate)
          )
          .slice(0, 3);

        setUpcomingEvents(sortedEvents);
      } catch (error) {
        if (!isMounted) return;

        console.error("Failed to load upcoming events:", error);
        setEventsError(
          error.response?.data?.message ||
            "Unable to load upcoming events. Please try again."
        );
      } finally {
        if (isMounted) {
          setLoadingEvents(false);
        }
      }
    };

    fetchUpcomingEvents();

    return () => {
      isMounted = false;
    };
  }, []);

  const formatDay = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
    });
  };

  const formatMonth = (date) => {
    return new Date(date)
      .toLocaleDateString("en-IN", {
        month: "short",
      })
      .toUpperCase();
  };

  const formatTime = (date) => {
    return (
      new Date(date).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }) + " onwards"
    );
  };

  return (
    <div>
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow">
              YOUR CAMPUS. YOUR EVENTS. YOUR MOMENTS.
            </p>

            <h1>
              Every Event.
              <br />
              One <span>Pass.</span>
            </h1>

            <p className="hero-description">
              Discover exciting college events, book your tickets,
              and make memories that last a lifetime.
            </p>

            <div className="hero-buttons">
              <Link to="/events" className="primary-btn">
                Explore Events <ArrowRight size={18} />
              </Link>

              <Link to="/register" className="secondary-btn">
                Get Started
              </Link>
            </div>

            <div className="features">
              <div>
                <CalendarDays />
                <span>Easy Registration</span>
              </div>
              <div>
                <Ticket />
                <span>Digital Tickets</span>
              </div>
              <div>
                <ShieldCheck />
                <span>Secure Entry</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="ticket-card">
              <div className="ticket-top">
                <span>PASSENTRY</span>
                <Ticket size={24} />
              </div>

              <div className="ticket-art">✦</div>

              <p className="ticket-label">YOUR NEXT EXPERIENCE</p>
              <h2>Make It Happen.</h2>

              <div className="ticket-bottom">
                <span>ONE PASS. ENDLESS MEMORIES.</span>
                <span>PE-2026</span>
              </div>
            </div>
          </div>
        </section>

        {/* UPCOMING EVENTS */}
        <section className="upcoming-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">DON'T MISS OUT</p>
              <h2>
                Upcoming <span>Events</span>
              </h2>
              <p className="section-description">
                Your next unforgettable campus experience is waiting.
              </p>
            </div>

            <Link to="/events" className="view-all">
              View All Events <ArrowRight size={17} />
            </Link>
          </div>

          <div className="upcoming-list">
            {loadingEvents ? (
              <div className="upcoming-message">
                <p>Loading upcoming events...</p>
              </div>
            ) : eventsError ? (
              <div className="upcoming-message">
                <p>{eventsError}</p>
                <Link to="/events" className="view-all">
                  Explore Events <ArrowRight size={16} />
                </Link>
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="upcoming-message">
                <CalendarDays size={30} />
                <h3>No Upcoming Events Yet</h3>
                <p>
                  New campus experiences will appear here once they are published.
                </p>
              </div>
            ) : (
              upcomingEvents.map((event) => (
                <div className="upcoming-item" key={event._id}>
                  <div className="event-date">
                    <strong>{formatDay(event.eventDate)}</strong>
                    <span>{formatMonth(event.eventDate)}</span>
                  </div>

                  <div className="event-info">
                    <span className="event-category">
                      {event.category?.toUpperCase()}
                    </span>

                    <h3>{event.title}</h3>

                    <div className="event-meta">
                      <span>
                        <Clock size={14} />
                        {formatTime(event.eventDate)}
                      </span>

                      <span>
                        <MapPin size={14} />
                        {event.venue}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/events/${event._id}`}
                    className="event-arrow"
                    aria-label={`View ${event.title}`}
                  >
                    <ArrowRight size={20} />
                  </Link>
                </div>
              ))
            )}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section">
          <div className="how-heading">
            <p className="eyebrow">SIMPLE. QUICK. SEAMLESS.</p>
            <h2>
              How PassEntry <span>Works</span>
            </h2>
            <p className="section-description">
              Three simple steps between you and your next big experience.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-icon">
                <Search size={27} />
              </div>
              <span className="step-number">01</span>
              <h3>Discover Events</h3>
              <p>Explore exciting events happening around your campus.</p>
            </div>

            <div className="step-card">
              <div className="step-icon">
                <Ticket size={27} />
              </div>
              <span className="step-number">02</span>
              <h3>Book Your Pass</h3>
              <p>Register for your favourite event and secure your ticket.</p>
            </div>

            <div className="step-card">
              <div className="step-icon">
                <ShieldCheck size={27} />
              </div>
              <span className="step-number">03</span>
              <h3>Scan & Enter</h3>
              <p>Show your unique QR ticket and enjoy a hassle-free entry.</p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;