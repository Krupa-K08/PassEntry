
const express = require("express");
const router = express.Router();

const Event = require("../models/Event");

// GET all published upcoming events
router.get("/", async (req, res) => {
  try {
    const events = await Event.find({
      status: "published",
      eventDate: { $gte: new Date() }
    }).sort({ eventDate: 1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message
    });
  }
});

// TEMPORARY: Create a sample event for testing
router.post("/test", async (req, res) => {
  try {
    const testEvent = new Event({
      title: "PassEntry Test Event",
      description: "This is our first event stored in MongoDB!",
      eventDate: new Date("2027-01-15T10:00:00"),
      venue: "College Auditorium",
      ticketPrice: 100,
      capacity: 200,
      category: "cultural",
      organiserType: "college_team",
      organiserName: "College Cultural Committee",
      structure: "standalone",
      status: "published",
      permissionLetterVerified: true
    });

    await testEvent.save();

    res.status(201).json({
      success: true,
      message: "Test event created successfully!",
      event: testEvent
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create test event",
      error: error.message
    });
  }
});

module.exports = router;
