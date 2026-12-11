
const express = require("express");
const router = express.Router();

const Event = require("../models/Event");

const {
  createEvent,
  getSecretaryEvents,
  getSecretaryEventById,
  getEventById,
  updateEvent,
  publishEvent,
  cancelEvent,
} = require("../controllers/eventController");

const {
  protect,
  secretaryOnly,
} = require("../middleware/authMiddleware");

// PUBLIC: published upcoming parent events
router.get("/", async (req, res) => {
  try {
    const events = await Event.find({
      parentEvent: null,
      status: "published",
      eventDate: { $gte: new Date() },
    }).sort({ eventDate: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get public events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events.",
    });
  }
});

// SECRETARY: all managed parent events and their activities
router.get("/manage", protect, secretaryOnly, getSecretaryEvents);
router.get("/manage/:id", protect, secretaryOnly, getSecretaryEventById);

// STUDENT: one published parent event with its activities
router.get("/:id", getEventById);

// SECRETARY: create, edit, publish and cancel
router.post("/", protect, secretaryOnly, createEvent);
router.put("/:id", protect, secretaryOnly, updateEvent);
router.patch("/:id/publish", protect, secretaryOnly, publishEvent);
router.patch("/:id/cancel", protect, secretaryOnly, cancelEvent);

module.exports = router;
