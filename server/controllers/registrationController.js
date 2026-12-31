const crypto = require("crypto");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const QRCode = require("qrcode");

const Event = require("../models/Event");
const Registration = require("../models/Registration");

const razorpay =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })
    : null;

const generateCode = (prefix) =>
  `${prefix}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

const generateQr = async (qrToken) => {
  return QRCode.toDataURL(`PASSENTRY:${qrToken}`);
};

const isStudent = (req, res) => {
  if (req.student.role !== "student") {
    res.status(403).json({
      success: false,
      message: "Only students can register for events.",
    });
    return false;
  }

  return true;
};

// Validate the selected event/activity.
const getBookableEvent = async (eventId) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return { error: "Invalid event ID.", status: 400 };
  }

  const event = await Event.findById(eventId);

  if (!event || event.status !== "published") {
    return { error: "This event is not available for registration.", status: 404 };
  }

  if (new Date(event.eventDate) < new Date()) {
    return { error: "Registration for this event has closed.", status: 400 };
  }

  // A multi-activity parent cannot be booked directly.
  if (event.structure === "multi_activity" && !event.parentEvent) {
    return {
      error: "Please select an individual activity.",
      status: 400,
    };
  }

  return { event };
};

// Atomically claim one available seat.
const claimSeat = async (eventId) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "published",
      $expr: {
        $lt: ["$registeredCount", "$capacity"],
      },
    },
    {
      $inc: { registeredCount: 1 },
    },
    { new: true }
  );
};

const releaseSeat = async (eventId) => {
  await Event.updateOne(
    {
      _id: eventId,
      registeredCount: { $gt: 0 },
    },
    {
      $inc: { registeredCount: -1 },
    }
  );
};

// FREE EVENT REGISTRATION
const registerFreeEvent = async (req, res) => {
  let seatClaimed = false;
  let registration = null;

  try {
    if (!isStudent(req, res)) return;

    const { eventId } = req.body;

    const result = await getBookableEvent(eventId);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    const event = result.event;

    if (Number(event.ticketPrice) !== 0) {
      return res.status(400).json({
        success: false,
        message: "This is a paid event. Please use the payment process.",
      });
    }

    const existing = await Registration.findOne({
      student: req.student._id,
      event: event._id,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "You already have a registration for this event.",
      });
    }

    const availableEvent = await claimSeat(event._id);

    if (!availableEvent) {
      return res.status(409).json({
        success: false,
        message: "Sorry, this event is fully booked.",
      });
    }

    seatClaimed = true;

    const bookingId = generateCode("PE");
    const ticketCode = generateCode("TKT");
    const qrToken = crypto.randomBytes(32).toString("hex");
    const qrCode = await generateQr(qrToken);

    registration = await Registration.create({
      bookingId,
      student: req.student._id,
      event: event._id,
      ticketCode,
      qrToken,
      qrCode,
      status: "confirmed",
      paymentStatus: "not_required",
      amountPaid: 0,
      paymentMethod: "free",
    });

    return res.status(201).json({
      success: true,
      message: "Free event registration successful!",
      registration: {
        bookingId: registration.bookingId,
        ticketCode: registration.ticketCode,
        qrCode: registration.qrCode,
        event: event.title,
        amountPaid: 0,
        paymentStatus: registration.paymentStatus,
        status: registration.status,
      },
    });
  } catch (error) {
    console.error("Free registration error:", error);

    if (registration) {
      await Registration.findByIdAndDelete(registration._id);
    }

    if (seatClaimed) {
      await releaseSeat(req.body.eventId);
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You already have a registration for this event.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to complete registration.",
    });
  }
};

// CREATE RAZORPAY ORDER
const createPaymentOrder = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const { eventId } = req.body;

    const result = await getBookableEvent(eventId);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    const event = result.event;
    const amount = Number(event.ticketPrice);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "This event does not require payment.",
      });
    }

    const existing = await Registration.findOne({
      student: req.student._id,
      event: event._id,
    });

    if (existing) {
      if (
        existing.status === "pending" &&
        existing.paymentStatus === "pending" &&
        existing.razorpayOrderId
      ) {
        return res.status(200).json({
          success: true,
          message: "Continue with your existing payment.",
          order: {
            id: existing.razorpayOrderId,
            amount: Math.round(amount * 100),
            currency: "INR",
          },
          key: process.env.RAZORPAY_KEY_ID,
          bookingId: existing.bookingId,
        });
      }

      return res.status(409).json({
        success: false,
        message: "You already have a registration for this event.",
      });
    }

    const bookingId = generateCode("PE");
    const ticketCode = generateCode("TKT");
    const qrToken = crypto.randomBytes(32).toString("hex");

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: "INR",
      receipt: bookingId,
      notes: {
        bookingId,
        studentId: req.student._id.toString(),
        eventId: event._id.toString(),
      },
    });

    const registration = await Registration.create({
      bookingId,
      student: req.student._id,
      event: event._id,
      ticketCode,
      qrToken,
      status: "pending",
      paymentStatus: "pending",
      amountPaid: 0,
      paymentMethod: "razorpay",
      razorpayOrderId: order.id,
    });

    return res.status(201).json({
      success: true,
      message: "Payment order created.",
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      key: process.env.RAZORPAY_KEY_ID,
      bookingId: registration.bookingId,
      student: {
        name: req.student.name,
        email: req.student.email,
      },
      event: {
        title: event.title,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A registration already exists for this event.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create payment order.",
    });
  }
};

// VERIFY PAYMENT AND GENERATE QR

const verifyPayment = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are incomplete.",
      });
    }

    const registration = await Registration.findOne({
      student: req.student._id,
      razorpayOrderId: razorpay_order_id,
      paymentMethod: "razorpay",
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    // Idempotency: repeated verification must not create another ticket.
    if (
      registration.status === "confirmed" &&
      registration.paymentStatus === "paid"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment already verified.",
        registration: {
          bookingId: registration.bookingId,
          ticketCode: registration.ticketCode,
          qrCode: registration.qrCode,
          status: registration.status,
        },
      });
    }

    if (registration.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "This registration is no longer pending.",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const received = Buffer.from(razorpay_signature);
    const expected = Buffer.from(expectedSignature);

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment signature verification failed.",
      });
    }

    // Verify payment status directly with Razorpay as well.
    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      payment.order_id !== razorpay_order_id ||
      payment.status !== "captured"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment has not been successfully captured.",
      });
    }

    const event = await Event.findById(registration.event);

    if (!event || event.status !== "published") {
      return res.status(400).json({
        success: false,
        message: "This event is no longer available.",
      });
    }

    const qrCode = await generateQr(registration.qrToken);

    // Claim capacity only after payment is verified.
    const availableEvent = await claimSeat(event._id);

    if (!availableEvent) {
      // Payment was received but capacity is unavailable.
      // Attempt an automatic refund; no ticket is issued.
      try {
        await razorpay.payments.refund(razorpay_payment_id);

        registration.status = "cancelled";
        registration.paymentStatus = "refunded";
        registration.razorpayPaymentId = razorpay_payment_id;
        registration.razorpaySignature = razorpay_signature;
        await registration.save();

        return res.status(409).json({
          success: false,
          message:
            "The event became full. Your payment refund has been requested.",
        });
      } catch (refundError) {
        console.error("Automatic refund error:", refundError);

        return res.status(500).json({
          success: false,
          message:
            "Payment succeeded but the event is full. Please contact the PassEntry administrator for a refund.",
        });
      }
    }

    registration.status = "confirmed";
    registration.paymentStatus = "paid";
    registration.amountPaid = payment.amount / 100;
    registration.razorpayPaymentId = razorpay_payment_id;
    registration.razorpaySignature = razorpay_signature;
    registration.qrCode = qrCode;

    await registration.save();

    return res.status(200).json({
      success: true,
      message: "Payment verified! Your ticket is confirmed.",
      registration: {
        bookingId: registration.bookingId,
        ticketCode: registration.ticketCode,
        qrCode: registration.qrCode,
        amountPaid: registration.amountPaid,
        paymentStatus: registration.paymentStatus,
        status: registration.status,
      },
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify payment.",
    });
  }
};

// MARK A PAYMENT ATTEMPT AS FAILED
const paymentFailed = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const { orderId } = req.body;

    const registration = await Registration.findOne({
      student: req.student._id,
      razorpayOrderId: orderId,
      status: "pending",
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Pending payment registration not found.",
      });
    }

    registration.status = "cancelled";
    registration.paymentStatus = "failed";

    await registration.save();

    return res.status(200).json({
      success: true,
      message: "Payment attempt marked as failed.",
    });
  } catch (error) {
    console.error("Payment failure update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update payment status.",
    });
  }
};

// STUDENT REGISTRATION HISTORY

const getMyRegistrations = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const registrations = await Registration.find({
      student: req.student._id,
      status: { $in: ["confirmed", "checked_in"] },
    })
      .populate({
        path: "event",
        select:
          "title eventDate venue ticketPrice category organiserName parentEvent",
        populate: {
          path: "parentEvent",
          select: "title",
        },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });
  } catch (error) {
    console.error("Get registrations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your registrations.",
    });
  }
};


/* =========================================
   SECRETARY: GET EVENT ATTENDANCE
========================================= */

const getEventAttendance = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Include child activities when viewing a multi-activity parent.
    let eventIds = [event._id];

    if (event.structure === "multi_activity" && !event.parentEvent) {
      const activities = await Event.find({
        parentEvent: event._id,
      }).select("_id");

      eventIds = [
        event._id,
        ...activities.map((activity) => activity._id),
      ];
    }

    const registrations = await Registration.find({
      event: { $in: eventIds },
      status: { $in: ["confirmed", "checked_in"] },
      paymentStatus: { $in: ["not_required", "paid"] },
    })
      .populate("student", "name email rollNumber academicYear branch")
      .populate("event", "title")
      .sort({ createdAt: -1 });

    const presentCount = registrations.filter(
      (registration) => registration.status === "checked_in"
    ).length;

    return res.status(200).json({
      success: true,
      event: {
        id: event._id,
        title: event.title,
      },
      totalRegistered: registrations.length,
      presentCount,
      absentCount: registrations.length - presentCount,
      attendees: registrations.map((registration) => ({
        _id: registration._id,
        name: registration.student?.name || "Unknown",
        email: registration.student?.email || "",
        rollNumber: registration.student?.rollNumber || "",
        activity: registration.event?.title || event.title,
        status: registration.status,
        checkedInAt: registration.checkedInAt,
      })),
    });
  } catch (error) {
    console.error("Get event attendance error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch attendance.",
    });
  }
};


/* =========================================
   SECRETARY: SCAN AND CHECK IN TICKET
========================================= */


const checkInTicket = async (req, res) => {
  try {
    const { qrValue, eventId } = req.body;

    if (!qrValue || typeof qrValue !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid QR code.",
      });
    }

    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event selection.",
      });
    }

    const selectedEvent = await Event.findById(eventId);

    if (!selectedEvent || selectedEvent.status !== "published") {
      return res.status(404).json({
        success: false,
        message: "Selected event is unavailable.",
      });
    }

    // A parent event accepts tickets for its child activities.
    let allowedEventIds = [selectedEvent._id.toString()];

    if (
      selectedEvent.structure === "multi_activity" &&
      !selectedEvent.parentEvent
    ) {
      const activities = await Event.find({
        parentEvent: selectedEvent._id,
      }).select("_id");

      allowedEventIds.push(
        ...activities.map((activity) => activity._id.toString())
      );
    }

    const qrToken = qrValue.trim().replace(/^PASSENTRY:/i, "");

    const registration = await Registration.findOne({
      qrToken,
    }).populate("event", "title status");

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Invalid PassEntry ticket. Registration not found.",
      });
    }

    // Make sure the ticket belongs to the selected event.
    if (
      !registration.event ||
      !allowedEventIds.includes(registration.event._id.toString())
    ) {
      return res.status(400).json({
        success: false,
        message: "This ticket belongs to a different event.",
      });
    }

    if (registration.status === "checked_in") {
      return res.status(409).json({
        success: false,
        alreadyCheckedIn: true,
        message: "This ticket has already been checked in.",
        checkedInAt: registration.checkedInAt,
      });
    }

    if (
      registration.status !== "confirmed" ||
      !["not_required", "paid"].includes(registration.paymentStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "This ticket is not valid for attendance.",
      });
    }

    if (registration.event.status !== "published") {
      return res.status(400).json({
        success: false,
        message: "This event is not available for check-in.",
      });
    }

    // Atomic update prevents duplicate check-ins.
    const checkedInRegistration =
      await Registration.findOneAndUpdate(
        {
          _id: registration._id,
          status: "confirmed",
          paymentStatus: { $in: ["not_required", "paid"] },
        },
        {
          $set: {
            status: "checked_in",
            checkedInAt: new Date(),
            checkedInBy: req.student._id,
          },
        },
        { new: true }
      ).populate("student", "name email rollNumber");

    if (!checkedInRegistration) {
      const latestRegistration = await Registration.findById(
        registration._id
      );

      if (latestRegistration?.status === "checked_in") {
        return res.status(409).json({
          success: false,
          alreadyCheckedIn: true,
          message: "This ticket has already been checked in.",
          checkedInAt: latestRegistration.checkedInAt,
        });
      }

      return res.status(400).json({
        success: false,
        message: "This ticket is no longer valid for check-in.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Attendance marked successfully!",
      attendee: {
        name: checkedInRegistration.student?.name || "Unknown",
        email: checkedInRegistration.student?.email || "",
        rollNumber: checkedInRegistration.student?.rollNumber || "",
        ticketCode: checkedInRegistration.ticketCode,
        checkedInAt: checkedInRegistration.checkedInAt,
      },
    });
  } catch (error) {
    console.error("Ticket check-in error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check in this ticket.",
    });
  }
};

module.exports = {
  registerFreeEvent,
  createPaymentOrder,
  verifyPayment,
  paymentFailed,
  getMyRegistrations,
  checkInTicket,
  getEventAttendance,
};