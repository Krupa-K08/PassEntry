
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    // Basic event information
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    // Date and time
    eventDate: {
      type: Date,
      required: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    // Ticket and registration details
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
    },

    registeredCount: {
  type: Number,
  default: 0,
  min: 0,
},

    posterUrl: {
      type: String,
      default: "",
    },

    // Event classification
    category: {
      type: String,
      enum: ["technical", "cultural", "workshop", "sports", "other"],
      required: true,
    },

    organiserType: {
      type: String,
      enum: ["college_team", "club"],
      required: true,
    },

    organiserName: {
      type: String,
      required: true,
      trim: true,
    },

    // Event structure
    structure: {
      type: String,
      enum: ["standalone", "multi_activity"],
      default: "standalone",
    },

    // Parent fest for individual activities
    parentEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      default: null,
    },

    // Secretary-controlled publication status
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;