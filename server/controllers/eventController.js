const mongoose = require("mongoose");
const Event = require("../models/Event");

// Reusable parent-event validation
const validateParentEvent = async (parentEventId, currentEventId = null) => {
  if (!parentEventId) {
    return { valid: true, parent: null };
  }

  if (!mongoose.Types.ObjectId.isValid(parentEventId)) {
    return {
      valid: false,
      status: 400,
      message: "Invalid parent event ID.",
    };
  }

  if (
    currentEventId &&
    parentEventId.toString() === currentEventId.toString()
  ) {
    return {
      valid: false,
      status: 400,
      message: "An event cannot be its own parent.",
    };
  }

  const parent = await Event.findById(parentEventId);

  if (!parent) {
    return {
      valid: false,
      status: 404,
      message: "Parent event not found.",
    };
  }

  if (parent.structure !== "multi_activity" || parent.parentEvent) {
    return {
      valid: false,
      status: 400,
      message:
        "Activities can only belong to a parent multi-activity event.",
    };
  }

  return { valid: true, parent };
};

// CREATE EVENT (Secretary only)
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      eventDate,
      venue,
      ticketPrice,
      capacity,
      posterUrl,
      category,
      organiserType,
      organiserName,
      structure,
      parentEvent,
      status,
    } = req.body;

    if (
      !title ||
      !description ||
      !eventDate ||
      !venue ||
      capacity === undefined ||
      !category ||
      !organiserType ||
      !organiserName
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required event details.",
      });
    }

    const parsedDate = new Date(eventDate);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid event date.",
      });
    }

    if (parsedDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Event date must be in the future.",
      });
    }

    const finalTicketPrice =
      ticketPrice === undefined ? 0 : ticketPrice;

    if (
      typeof finalTicketPrice !== "number" ||
      !Number.isFinite(finalTicketPrice) ||
      finalTicketPrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Ticket price must be a valid non-negative number.",
      });
    }

    if (
      typeof capacity !== "number" ||
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a positive whole number.",
      });
    }

    const finalStatus = status || "draft";

    if (!["draft", "published"].includes(finalStatus)) {
      return res.status(400).json({
        success: false,
        message: "New events can only be created as draft or published.",
      });
    }

    const finalStructure = structure || "standalone";

    if (!["standalone", "multi_activity"].includes(finalStructure)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event structure.",
      });
    }

    if (parentEvent) {
      const parentValidation = await validateParentEvent(parentEvent);

      if (!parentValidation.valid) {
        return res.status(parentValidation.status).json({
          success: false,
          message: parentValidation.message,
        });
      }
    }

    const newEvent = new Event({
      title: title.trim(),
      description: description.trim(),
      eventDate: parsedDate,
      venue: venue.trim(),
      ticketPrice: finalTicketPrice,
      capacity,
      posterUrl: posterUrl || "",
      category,
      organiserType,
      organiserName: organiserName.trim(),
      structure: finalStructure,
      parentEvent: parentEvent || null,
      status: finalStatus,
    });

    await newEvent.save();

    return res.status(201).json({
      success: true,
      message: "Event created successfully!",
      event: newEvent,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event details.",
        errors: Object.values(error.errors).map(
          (item) => item.message
        ),
      });
    }

    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create event.",
    });
  }
};

// GET ALL EVENTS FOR SECRETARY
// Includes drafts, published and cancelled events
const getSecretaryEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .sort({ eventDate: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get secretary events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch managed events.",
    });
  }
};

// GET ONE EVENT FOR SECRETARY
const getSecretaryEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("Get secretary event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
};

// GET ONE PUBLISHED UPCOMING EVENT
// Student-facing event details
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      status: "published",
      eventDate: { $gte: new Date() },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found or is not currently available.",
      });
    }

    return res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("Get event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
};

// UPDATE EVENT DETAILS (Secretary only)
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled events cannot be edited.",
      });
    }

    // Status cannot be changed through the edit endpoint.
    const allowedFields = [
      "title",
      "description",
      "eventDate",
      "venue",
      "ticketPrice",
      "capacity",
      "posterUrl",
      "category",
      "organiserType",
      "organiserName",
      "structure",
      "parentEvent",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one event field to update.",
      });
    }

    if (
      updates.title !== undefined &&
      (typeof updates.title !== "string" || !updates.title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Event title cannot be empty.",
      });
    }

    if (
      updates.description !== undefined &&
      (typeof updates.description !== "string" ||
        !updates.description.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Event description cannot be empty.",
      });
    }

    if (
      updates.venue !== undefined &&
      (typeof updates.venue !== "string" || !updates.venue.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Event venue cannot be empty.",
      });
    }

    if (
      updates.organiserName !== undefined &&
      (typeof updates.organiserName !== "string" ||
        !updates.organiserName.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Organiser name cannot be empty.",
      });
    }

    if (updates.eventDate !== undefined) {
      const parsedDate = new Date(updates.eventDate);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate <= new Date()
      ) {
        return res.status(400).json({
          success: false,
          message: "Event date must be a valid future date.",
        });
      }

      updates.eventDate = parsedDate;
    }

    if (updates.ticketPrice !== undefined) {
      if (
        typeof updates.ticketPrice !== "number" ||
        !Number.isFinite(updates.ticketPrice) ||
        updates.ticketPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Ticket price must be a valid non-negative number.",
        });
      }
    }

    if (updates.capacity !== undefined) {
      if (
        typeof updates.capacity !== "number" ||
        !Number.isInteger(updates.capacity) ||
        updates.capacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Capacity must be a positive whole number.",
        });
      }
    }

    if (updates.posterUrl !== undefined &&
        typeof updates.posterUrl !== "string") {
      return res.status(400).json({
        success: false,
        message: "Poster URL must be a string.",
      });
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      updates.description = updates.description.trim();
    }

    if (updates.venue !== undefined) {
      updates.venue = updates.venue.trim();
    }

    if (updates.organiserName !== undefined) {
      updates.organiserName = updates.organiserName.trim();
    }

    if (updates.structure !== undefined &&
        !["standalone", "multi_activity"].includes(updates.structure)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event structure.",
      });
    }

    // Validate parent relationship if it is being changed.
    const resultingParent =
      updates.parentEvent !== undefined
        ? updates.parentEvent
        : event.parentEvent;

    if (resultingParent) {
      const parentValidation = await validateParentEvent(
        resultingParent,
        event._id
      );

      if (!parentValidation.valid) {
        return res.status(parentValidation.status).json({
          success: false,
          message: parentValidation.message,
        });
      }
    }

    Object.assign(event, updates);

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event updated successfully!",
      event,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event details.",
        errors: Object.values(error.errors).map(
          (item) => item.message
        ),
      });
    }

    console.error("Update event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event.",
    });
  }
};

// PUBLISH EVENT (Secretary only)
const publishEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled events cannot be published.",
      });
    }

    if (event.eventDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Past events cannot be published.",
      });
    }

    if (event.status === "published") {
      return res.status(200).json({
        success: true,
        message: "This event is already published.",
        event,
      });
    }

    event.status = "published";
    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event published successfully!",
      event,
    });
  } catch (error) {
    console.error("Publish event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to publish event.",
    });
  }
};

// CANCEL EVENT (Secretary only)
const cancelEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "cancelled") {
      return res.status(200).json({
        success: true,
        message: "This event is already cancelled.",
        event,
      });
    }

    event.status = "cancelled";
    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event cancelled successfully.",
      event,
    });
  } catch (error) {
    console.error("Cancel event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel event.",
    });
  }
};

module.exports = {
  createEvent,
  getSecretaryEvents,
  getSecretaryEventById,
  getEventById,
  updateEvent,
  publishEvent,
  cancelEvent,
};