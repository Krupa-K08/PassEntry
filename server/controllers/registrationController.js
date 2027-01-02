const crypto = require("crypto");
const mongoose = require("mongoose");
const QRCode = require("qrcode");

const Event = require("../models/Event");
const Registration = require("../models/Registration");

const generateCode = (prefix) =>
  `${prefix}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

const generateQr = async (qrToken) =>
  QRCode.toDataURL(`PASSENTRY:${qrToken}`);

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
    return {
      error: "This event is not available for registration.",
      status: 404,
    };
  }

  if (new Date(event.eventDate) < new Date()) {
    return {
      error: "Registration for this event has closed.",
      status: 400,
    };
  }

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

/* =========================================
   FREE EVENT REGISTRATION
========================================= */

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

/* =========================================
   CREATE SIMULATED PAYMENT SESSION
========================================= */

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

    let registration = await Registration.findOne({
      student: req.student._id,
      event: event._id,
    });

    // A completed booking must never be duplicated.
    if (
      registration &&
      ["confirmed", "checked_in"].includes(registration.status)
    ) {
      return res.status(409).json({
        success: false,
        message: "You already have a confirmed registration for this event.",
      });
    }

    // Reuse an active demo payment session.
    if (
      registration &&
      registration.status === "pending" &&
      registration.paymentStatus === "pending" &&
      registration.paymentMethod === "simulation" &&
      registration.paymentReference
    ) {
      return res.status(200).json({
        success: true,
        message: "Continue with your existing demo payment.",
        paymentSession: {
          paymentReference: registration.paymentReference,
          amount,
          currency: "INR",
          bookingId: registration.bookingId,
          eventTitle: event.title,
        },
      });
    }

    const paymentReference = `PE-DEMO-${crypto
      .randomBytes(8)
      .toString("hex")
      .toUpperCase()}`;

    if (registration) {
      // Retry a previously failed or cancelled payment.
      registration.status = "pending";
      registration.paymentStatus = "pending";
      registration.paymentMethod = "simulation";
      registration.paymentReference = paymentReference;
      registration.amountPaid = 0;
      registration.qrCode = null;

      await registration.save();
    } else {
      registration = await Registration.create({
        bookingId: generateCode("PE"),
        student: req.student._id,
        event: event._id,
        ticketCode: generateCode("TKT"),
        qrToken: crypto.randomBytes(32).toString("hex"),
        status: "pending",
        paymentStatus: "pending",
        amountPaid: 0,
        paymentMethod: "simulation",
        paymentReference,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Demo payment session created.",
      paymentSession: {
        paymentReference: registration.paymentReference,
        amount,
        currency: "INR",
        bookingId: registration.bookingId,
        eventTitle: event.title,
        student: {
          name: req.student.name,
          email: req.student.email,
        },
      },
    });
  } catch (error) {
    console.error("Create demo payment session error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A registration already exists for this event.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create demo payment session.",
    });
  }
};

/* =========================================
   PROCESS SIMULATED PAYMENT
========================================= */

const verifyPayment = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const { paymentReference, outcome, paymentMethod } = req.body;

    if (!paymentReference || typeof paymentReference !== "string") {
      return res.status(400).json({
        success: false,
        message: "Payment reference is required.",
      });
    }

    if (!["success", "failure"].includes(outcome)) {
      return res.status(400).json({
        success: false,
        message: "Invalid demo payment outcome.",
      });
    }

    const allowedMethods = [
      "upi",
      "card",
      "netbanking",
      "wallet",
    ];

    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid payment method.",
      });
    }

    const registration = await Registration.findOne({
      student: req.student._id,
      paymentReference,
      paymentMethod: "simulation",
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: "Demo payment session not found.",
      });
    }

    // Idempotency: never issue another ticket for a confirmed payment.
    if (
      registration.status === "confirmed" &&
      registration.paymentStatus === "paid"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment already completed.",
        registration: {
          bookingId: registration.bookingId,
          ticketCode: registration.ticketCode,
          qrCode: registration.qrCode,
          amountPaid: registration.amountPaid,
          paymentStatus: registration.paymentStatus,
          status: registration.status,
        },
      });
    }

    if (
      registration.status !== "pending" ||
      registration.paymentStatus !== "pending"
    ) {
      return res.status(400).json({
        success: false,
        message: "This payment session is no longer active. Please retry.",
      });
    }

    // Demo failure: no ticket is confirmed or generated.
    if (outcome === "failure") {
      registration.status = "cancelled";
      registration.paymentStatus = "failed";

      await registration.save();

      return res.status(200).json({
        success: false,
        paymentFailed: true,
        message: "Demo payment failed. You can try again.",
      });
    }

    const event = await Event.findById(registration.event);

    if (!event || event.status !== "published") {
      registration.status = "cancelled";
      registration.paymentStatus = "failed";
      await registration.save();

      return res.status(400).json({
        success: false,
        message: "This event is no longer available.",
      });
    }

    if (new Date(event.eventDate) < new Date()) {
      registration.status = "cancelled";
      registration.paymentStatus = "failed";
      await registration.save();

      return res.status(400).json({
        success: false,
        message: "Registration for this event has closed.",
      });
    }

    // Claim capacity only when the demo payment succeeds.
    const availableEvent = await claimSeat(event._id);

    if (!availableEvent) {
      registration.status = "cancelled";
      registration.paymentStatus = "failed";
      await registration.save();

      return res.status(409).json({
        success: false,
        message: "Sorry, this event is fully booked.",
      });
    }

    try {
      const qrCode = await generateQr(registration.qrToken);

      registration.status = "confirmed";
      registration.paymentStatus = "paid";
      registration.amountPaid = Number(event.ticketPrice);
      registration.qrCode = qrCode;

      await registration.save();

      return res.status(200).json({
        success: true,
        message: "Demo payment successful! Your ticket is confirmed.",
        demo: true,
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
      // Release the seat if ticket creation or saving fails.
      await releaseSeat(event._id);
      throw error;
    }
  } catch (error) {
    console.error("Demo payment processing error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process demo payment.",
    });
  }
};

/* =========================================
   MARK A PAYMENT ATTEMPT AS FAILED
========================================= */

const paymentFailed = async (req, res) => {
  try {
    if (!isStudent(req, res)) return;

    const { paymentReference, orderId } = req.body;

    // Supports the new demo reference and legacy Razorpay order ID.
    const query = paymentReference
      ? {
          student: req.student._id,
          paymentReference,
          paymentMethod: "simulation",
          status: "pending",
        }
      : {
          student: req.student._id,
          razorpayOrderId: orderId,
          paymentMethod: "razorpay",
          status: "pending",
        };

    const registration = await Registration.findOne(query);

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

/* =========================================
   STUDENT REGISTRATION HISTORY
========================================= */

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