
const express = require("express");
const router = express.Router();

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

// ==========================================
// STUDENT: FETCH PUBLISHED UPCOMING EVENTS
// ==========================================

router.get("/", async (req, res) => {
  try {
    const Event = require("../models/Event");

    const events = await Event.find({
      status: "published",
      eventDate: { $gte: new Date() },
    }).sort({ eventDate: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Fetch events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events.",
    });
  }
});

// ==========================================
// SECRETARY: FETCH ALL MANAGED EVENTS
// ==========================================

router.get(
  "/manage",
  protect,
  secretaryOnly,
  getSecretaryEvents
);

// SECRETARY: FETCH ONE EVENT FOR EDITING

router.get(
  "/manage/:id",
  protect,
  secretaryOnly,
  getSecretaryEventById
);

// ==========================================
// STUDENT: FETCH ONE PUBLISHED EVENT
// ==========================================

router.get("/:id", getEventById);

// ==========================================
// SECRETARY: CREATE EVENT
// ==========================================

router.post(
  "/",
  protect,
  secretaryOnly,
  createEvent
);

// SECRETARY: UPDATE EVENT

router.put(
  "/:id",
  protect,
  secretaryOnly,
  updateEvent
);

// SECRETARY: PUBLISH EVENT

router.patch(
  "/:id/publish",
  protect,
  secretaryOnly,
  publishEvent
);

// SECRETARY: CANCEL EVENT

router.patch(
  "/:id/cancel",
  protect,
  secretaryOnly,
  cancelEvent
);

module.exports = router;