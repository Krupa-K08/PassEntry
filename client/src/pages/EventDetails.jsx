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
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Building2,
  Wallet,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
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
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  const [paymentSession, setPaymentSession] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentError, setPaymentError] = useState("");

  // These details stay in frontend state only.
  const [paymentDetails, setPaymentDetails] = useState({
    upiId: "",
    cardholder: "",
    cardLastFour: "",
    bank: "",
    wallet: "",
    walletMobile: "",
  });

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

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

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

  const formatPrice = (price) =>
    Number(price) === 0 ? "Free" : `₹${price}`;

  const isMultiActivity = event?.structure === "multi_activity";

  const getSelectedEventId = () =>
    isMultiActivity ? selectedActivity?._id : event?._id;

  // FREE REGISTRATION
  const registerFreeEvent = async (eventId) => {
    const response = await API.post(
      "/api/registrations/free",
      { eventId },
      { headers: getAuthHeaders() }
    );

    setBooking(response.data.registration);
  };

  // CREATE PAYMENT SESSION
  const createDemoPayment = async (eventId) => {
    const response = await API.post(
      "/api/registrations/create-order",
      { eventId },
      { headers: getAuthHeaders() }
    );

    const session = response.data.paymentSession;

    if (!session?.paymentReference) {
      throw new Error("Unable to create the payment session.");
    }

    setPaymentSession(session);
    setPaymentError("");
    setPaymentMethod("upi");
    setPaymentDetails({
      upiId: "",
      cardholder: "",
      cardLastFour: "",
      bank: "",
      wallet: "",
      walletMobile: "",
    });
    setShowCheckout(true);
  };

  // VALIDATE THE SELECTED PAYMENT METHOD
  const validatePaymentDetails = () => {
    if (paymentMethod === "upi") {
      if (!/^[\w.-]+@[\w.-]+$/.test(paymentDetails.upiId.trim())) {
        return "Please enter a valid demo UPI ID (example: student@upi).";
      }
    }

    if (paymentMethod === "card") {
      if (!paymentDetails.cardholder.trim()) {
        return "Please enter the cardholder name.";
      }

      if (!/^\d{4}$/.test(paymentDetails.cardLastFour.trim())) {
        return "Please enter the last four digits of your demo card.";
      }
    }

    if (paymentMethod === "netbanking" && !paymentDetails.bank) {
      return "Please select your bank.";
    }

    if (paymentMethod === "wallet") {
      if (!paymentDetails.wallet) {
        return "Please select a wallet.";
      }

      if (!/^\d{4}$/.test(paymentDetails.walletMobile.trim())) {
        return "Please enter the last four digits of your demo mobile number.";
      }
    }

    return "";
  };

  // PROCESS SIMULATED PAYMENT
  const processDemoPayment = async () => {
    if (!paymentSession || processing) return;

    const validationMessage = validatePaymentDetails();

    if (validationMessage) {
      setPaymentError(validationMessage);
      return;
    }

    try {
      setProcessing(true);
      setPaymentError("");

      // Simulate a short payment-processing experience.
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Only the payment reference and selected method are sent.
      // The entered demo details are never sent or stored.
      const response = await API.post(
        "/api/registrations/verify-payment",
        {
          paymentReference: paymentSession.paymentReference,
          outcome: "success",
          paymentMethod,
        },
        { headers: getAuthHeaders() }
      );

      if (response.data.success && response.data.registration) {
        setBooking(response.data.registration);
        setShowCheckout(false);
        setPaymentSession(null);
      } else {
        setPaymentError(
          response.data.message ||
            "Payment could not be confirmed. Please try again."
        );
      }
    } catch (err) {
      console.error("Payment processing error:", err);

      setPaymentError(
        err.response?.data?.message ||
          "Unable to process payment. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  // MAIN CONTINUE BUTTON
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
        await createDemoPayment(eventId);
      }
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to continue. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  const closeCheckout = () => {
    if (processing) return;

    setShowCheckout(false);
    setPaymentError("");
  };

  const updatePaymentDetail = (field, value) => {
    setPaymentDetails((previous) => ({
      ...previous,
      [field]: value,
    }));
    setPaymentError("");
  };

  const methods = [
    { id: "upi", label: "UPI", icon: Smartphone },
    { id: "card", label: "Cards", icon: CreditCard },
    { id: "netbanking", label: "Net Banking", icon: Building2 },
    { id: "wallet", label: "Wallet", icon: Wallet },
  ];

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
            {booking && (
              <section className="event-selection-summary booking-confirmation">
                <CheckCircle2 size={48} color="#C47A45" />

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

            {!booking && (
              <>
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

                {error && (
                  <div className="event-details-state event-inline-error">
                    {error}
                  </div>
                )}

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
                      {processing ? "Processing..." : "Continue"}

                      {!processing && <ArrowRight size={17} />}
                    </button>
                  </div>
                </section>
              </>
            )}
          </>
        ) : null}
      </main>

      {/* PAYMENT CHECKOUT */}
      {showCheckout && paymentSession && (
        <div
          className="payment-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCheckout();
          }}
        >
          <section className="payment-checkout">
            <div className="payment-header">
              <div className="payment-brand">
                <div className="payment-brand-icon">
                  <Ticket size={21} />
                </div>

                <div>
                  <strong>PassEntry</strong>
                  <span>Secure Checkout</span>
                </div>
              </div>

              <button
                className="payment-close"
                onClick={closeCheckout}
                disabled={processing}
                aria-label="Close checkout"
              >
                <X size={21} />
              </button>
            </div>

            <div className="payment-order-summary">
              <span>PAYMENT SUMMARY</span>
              <h2>{paymentSession.eventTitle}</h2>

              <div className="payment-amount-row">
                <span>Amount payable</span>
                <strong>
                  ₹{Number(paymentSession.amount).toFixed(2)}
                </strong>
              </div>
            </div>

            <div className="payment-body">
              <div className="payment-section-heading">
                <h3>Choose payment method</h3>
                <span>DEMO CHECKOUT</span>
              </div>

              <div className="payment-methods">
                {methods.map((method) => {
                  const Icon = method.icon;
                  const active = paymentMethod === method.id;

                  return (
                    <button
                      key={method.id}
                      type="button"
                      className={
                        active
                          ? "payment-method active"
                          : "payment-method"
                      }
                      onClick={() => {
                        setPaymentMethod(method.id);
                        setPaymentError("");
                      }}
                      disabled={processing}
                    >
                      <Icon size={20} />
                      <span>{method.label}</span>

                      <span className="payment-radio">
                        {active && <span />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* UPI DETAILS */}
              {paymentMethod === "upi" && (
                <div className="payment-detail-form">
                  <label htmlFor="demo-upi">UPI ID</label>
                  <input
                    id="demo-upi"
                    type="text"
                    placeholder="example@upi"
                    value={paymentDetails.upiId}
                    onChange={(e) =>
                      updatePaymentDetail("upiId", e.target.value)
                    }
                    disabled={processing}
                  />
                  <small>Enter a demo UPI ID. No real transaction occurs.</small>
                </div>
              )}

              {/* CARD DETAILS */}
              {paymentMethod === "card" && (
                <div className="payment-detail-form">
                  <label htmlFor="demo-cardholder">Cardholder name</label>
                  <input
                    id="demo-cardholder"
                    type="text"
                    placeholder="Name on card"
                    value={paymentDetails.cardholder}
                    onChange={(e) =>
                      updatePaymentDetail("cardholder", e.target.value)
                    }
                    disabled={processing}
                  />

                  <label htmlFor="demo-card-last-four">
                    Demo card last four digits
                  </label>
                  <input
                    id="demo-card-last-four"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="1234"
                    value={paymentDetails.cardLastFour}
                    onChange={(e) =>
                      updatePaymentDetail(
                        "cardLastFour",
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    disabled={processing}
                  />

                  <small>
                    Only four demo digits are requested. Do not enter actual
                    card details.
                  </small>
                </div>
              )}

              {/* NET BANKING DETAILS */}
              {paymentMethod === "netbanking" && (
                <div className="payment-detail-form">
                  <label htmlFor="demo-bank">Select your bank</label>
                  <select
                    id="demo-bank"
                    value={paymentDetails.bank}
                    onChange={(e) =>
                      updatePaymentDetail("bank", e.target.value)
                    }
                    disabled={processing}
                  >
                    <option value="">Choose a bank</option>
                    <option value="SBI">State Bank of India</option>
                    <option value="HDFC">HDFC Bank</option>
                    <option value="ICICI">ICICI Bank</option>
                    <option value="Axis">Axis Bank</option>
                    <option value="Kotak">Kotak Mahindra Bank</option>
                  </select>

                  <small>
                    No bank login, password or OTP is required.
                  </small>
                </div>
              )}

              {/* WALLET DETAILS */}
              {paymentMethod === "wallet" && (
                <div className="payment-detail-form">
                  <label htmlFor="demo-wallet">Select wallet</label>
                  <select
                    id="demo-wallet"
                    value={paymentDetails.wallet}
                    onChange={(e) =>
                      updatePaymentDetail("wallet", e.target.value)
                    }
                    disabled={processing}
                  >
                    <option value="">Choose a wallet</option>
                    <option value="Paytm">Paytm</option>
                    <option value="Amazon Pay">Amazon Pay</option>
                    <option value="Mobikwik">MobiKwik</option>
                    <option value="PhonePe">PhonePe</option>
                  </select>

                  <label htmlFor="demo-wallet-mobile">
                    Demo mobile last four digits
                  </label>
                  <input
                    id="demo-wallet-mobile"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="1234"
                    value={paymentDetails.walletMobile}
                    onChange={(e) =>
                      updatePaymentDetail(
                        "walletMobile",
                        e.target.value.replace(/\D/g, "").slice(0, 4)
                      )
                    }
                    disabled={processing}
                  />

                  <small>
                    Do not enter your actual wallet password or OTP.
                  </small>
                </div>
              )}

              {paymentError && (
                <div className="payment-error">
                  <AlertCircle size={17} />
                  <span>{paymentError}</span>
                </div>
              )}

              <button
                className="payment-pay-btn"
                onClick={processDemoPayment}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <LoaderCircle className="payment-spinner" size={19} />
                    Processing payment...
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} />
                    Pay ₹{Number(paymentSession.amount).toFixed(2)}
                  </>
                )}
              </button>

              <div className="payment-security-note">
                <ShieldCheck size={17} />
                <span>
                  Simulated checkout · No real money is charged
                </span>
              </div>
            </div>

            <div className="payment-footer">
              PassEntry Demo Checkout
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default EventDetails;