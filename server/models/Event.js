
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    // Basic event information
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    // Date and time of the event
    eventDate: {
      type: Date,
      required: true
    },

    venue: {
      type: String,
      required: true
    },

    // Ticket and registration details
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    capacity: {
      type: Number,
      required: true,
      min: 1
    },

    posterUrl: {
      type: String,
      default: ""
    },

    // Event classification
    category: {
      type: String,
      enum: ["technical", "cultural", "workshop", "sports", "other"],
      required: true
    },

    organiserType: {
      type: String,
      enum: ["college_team", "club"],
      required: true
    },

    organiserName: {
      type: String,
      required: true
    },

    // Event structure
    structure: {
      type: String,
      enum: ["standalone", "multi_activity"],
      default: "standalone"
    },

    // Links an activity to its parent fest/event
    parentEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      default: null
    },

    // Publication and approval
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "draft"
    },

    permissionLetterVerified: {
      type: Boolean,
      default: false
    },

    publishAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Calculate publication date: one calendar month before the event
eventSchema.pre("validate", function () {
  if (!this.eventDate) return;

  const eventDate = new Date(this.eventDate);

  const year = eventDate.getUTCFullYear();
  const month = eventDate.getUTCMonth();
  const day = eventDate.getUTCDate();

  // Handle month-end dates correctly
  const targetMonth = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(
    Date.UTC(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth() + 1, 0)
  ).getUTCDate();

  this.publishAt = new Date(
    Date.UTC(
      targetMonth.getUTCFullYear(),
      targetMonth.getUTCMonth(),
      Math.min(day, lastDay),
      eventDate.getUTCHours(),
      eventDate.getUTCMinutes(),
      eventDate.getUTCSeconds()
    )
  );
});

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
