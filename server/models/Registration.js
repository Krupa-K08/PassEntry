
const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },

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

    status: {
      type: String,
      enum: ["confirmed", "cancelled", "checked_in"],
      default: "confirmed",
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

// A student can register only once for a particular event.
registrationSchema.index(
  { student: 1, event: 1 },
  { unique: true }
);

const Registration = mongoose.model(
  "Registration",
  registrationSchema
);

module.exports = Registration;
