
const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

    // Parent event for standalone events; child activity for multi-activity events.
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    ticketCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    qrToken: {
      type: String,
      required: true,
      unique: true,
    },

    qrCode: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "checked_in"],
      default: "pending",
    },

    paymentStatus: {
      type: String,
      enum: ["not_required", "pending", "paid", "failed", "refunded"],
      default: "not_required",
    },

    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentMethod: {
      type: String,
      enum: ["free", "razorpay"],
      required: true,
    },

    razorpayOrderId: {
      type: String,
      default: null,
    },

    razorpayPaymentId: {
      type: String,
      default: null,
    },

    razorpaySignature: {
      type: String,
      default: null,
    },

    checkedInAt: {
      type: Date,
      default: null,
    },

    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One registration per student per event/activity.
registrationSchema.index(
  { student: 1, event: 1 },
  { unique: true }
);

const Registration = mongoose.model(
  "Registration",
  registrationSchema
);

module.exports = Registration;