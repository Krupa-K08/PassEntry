
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Ticket,
  ShieldCheck,
  MapPin,
  Clock,
  Search
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const upcomingEvents = [
  {
    day: "12",
    month: "DEC",
    name: "Annual Cultural Night",
    category: "CULTURAL",
    time: "5:00 PM onwards",
    venue: "Main College Auditorium"
  },
  {
    day: "15",
    month: "DEC",
    name: "Tech Hackathon 2026",
    category: "TECHNICAL",
    time: "9:00 AM onwards",
    venue: "Innovation Centre"
  },
  {
    day: "19",
    month: "DEC",
    name: "Battle of Bands",
    category: "MUSIC",
    time: "6:00 PM onwards",
    venue: "College Amphitheatre"
  }
];

function Home() {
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
              <h2>Upcoming <span>Events</span></h2>
              <p className="section-description">
                Your next unforgettable campus experience is waiting.
              </p>
            </div>

            <Link to="/events" className="view-all">
              View All Events <ArrowRight size={17} />
            </Link>
          </div>

          <div className="upcoming-list">
            {upcomingEvents.map((event, index) => (
              <div className="upcoming-item" key={event.name}>
                <div className="event-date">
                  <strong>{event.day}</strong>
                  <span>{event.month}</span>
                </div>

                <div className="event-info">
                  <span className="event-category">{event.category}</span>
                  <h3>{event.name}</h3>

                  <div className="event-meta">
                    <span><Clock size={14} /> {event.time}</span>
                    <span><MapPin size={14} /> {event.venue}</span>
                  </div>
                </div>

                <Link
                  to="/events"
                  className="event-arrow"
                  aria-label={`View ${event.name}`}
                >
                  <ArrowRight size={20} />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="how-section">
          <div className="how-heading">
            <p className="eyebrow">SIMPLE. QUICK. SEAMLESS.</p>
            <h2>How PassEntry <span>Works</span></h2>
            <p className="section-description">
              Three simple steps between you and your next big experience.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-icon"><Search size={27} /></div>
              <span className="step-number">01</span>
              <h3>Discover Events</h3>
              <p>Explore exciting events happening around your campus.</p>
            </div>

            <div className="step-card">
              <div className="step-icon"><Ticket size={27} /></div>
              <span className="step-number">02</span>
              <h3>Book Your Pass</h3>
              <p>Register for your favourite event and secure your ticket.</p>
            </div>

            <div className="step-card">
              <div className="step-icon"><ShieldCheck size={27} /></div>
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
