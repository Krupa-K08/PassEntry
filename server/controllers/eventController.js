
const mongoose = require("mongoose");
const Event = require("../models/Event");

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateFutureDate = (date) => {
  const parsedDate = new Date(date);

  return (
    date &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate > new Date()
  );
};

const validateParentEvent = async (parentEventId, currentEventId = null) => {
  if (!isValidId(parentEventId)) {
    return {
      valid: false,
      message: "Invalid parent event ID.",
    };
  }

  if (
    currentEventId &&
    parentEventId.toString() === currentEventId.toString()
  ) {
    return {
      valid: false,
      message: "An event cannot be its own parent.",
    };
  }

  const parent = await Event.findById(parentEventId);

  if (!parent) {
    return {
      valid: false,
      message: "Parent event not found.",
    };
  }

  if (parent.structure !== "multi_activity" || parent.parentEvent) {
    return {
      valid: false,
      message: "Selected event cannot be used as a parent.",
    };
  }

  return {
    valid: true,
    parent,
  };
};

// Child activities inherit common information from the parent.
const makeChildData = (parent, activity) => ({
  title: activity.name.trim(),
  description: parent.description,
  eventDate: parent.eventDate,
  venue: parent.venue,
  ticketPrice: Number(activity.ticketPrice),
  capacity: Number(parent.capacity),
  posterUrl: parent.posterUrl || "",
  category: parent.category,
  organiserType: parent.organiserType,
  organiserName: activity.organiserName.trim(),
  structure: "standalone",
  parentEvent: parent._id,
  status: parent.status,
});

// Validate the activity list before creating or updating anything.
const validateActivities = (activities) => {
  if (!Array.isArray(activities) || activities.length === 0) {
    return {
      valid: false,
      message: "Add at least one activity.",
    };
  }

  const seenIds = new Set();

  for (const activity of activities) {
    // 1. Validate activity name.
    if (
      !activity ||
      typeof activity.name !== "string" ||
      !activity.name.trim()
    ) {
      return {
        valid: false,
        message: "Every activity must have a name.",
      };
    }

    // 2. Validate organising department / club.
    if (
      typeof activity.organiserName !== "string" ||
      !activity.organiserName.trim()
    ) {
      return {
        valid: false,
        message: `Please enter the organising department for ${activity.name}.`,
      };
    }

    // 3. Validate ticket price.
    const price = Number(activity.ticketPrice);

    if (!Number.isFinite(price) || price < 0) {
      return {
        valid: false,
        message: `Enter a valid ticket price for ${activity.name}.`,
      };
    }

    // 4. Validate activity ID when updating.
    if (activity._id) {
      if (!isValidId(activity._id)) {
        return {
          valid: false,
          message: "Invalid activity ID.",
        };
      }

      const id = activity._id.toString();

      if (seenIds.has(id)) {
        return {
          valid: false,
          message: "An activity was included more than once.",
        };
      }

      seenIds.add(id);
    }
  }

  return { valid: true };
};

const validateCommonFields = (data) => {
  const {
    title,
    description,
    eventDate,
    venue,
    capacity,
    category,
    organiserType,
    organiserName,
    structure,
  } = data;

  if (
    !title?.trim() ||
    !description?.trim() ||
    !venue?.trim() ||
    !organiserName?.trim() ||
    !eventDate ||
    capacity === undefined
  ) {
    return {
      valid: false,
      message: "Please provide all required event details.",
    };
  }

  if (!validateFutureDate(eventDate)) {
    return {
      valid: false,
      message: "Event date must be in the future.",
    };
  }

  if (
    !Number.isInteger(Number(capacity)) ||
    Number(capacity) < 1
  ) {
    return {
      valid: false,
      message: "Capacity must be a positive whole number.",
    };
  }

  if (
    !["technical", "cultural", "workshop", "sports", "other"].includes(
      category
    )
  ) {
    return {
      valid: false,
      message: "Invalid event category.",
    };
  }

  if (!["college_team", "club"].includes(organiserType)) {
    return {
      valid: false,
      message: "Invalid organiser type.",
    };
  }

  if (!["standalone", "multi_activity"].includes(structure)) {
    return {
      valid: false,
      message: "Invalid event structure.",
    };
  }

  return { valid: true };
};

// --------------------------------------------------
// CREATE EVENT
// --------------------------------------------------

const createEvent = async (req, res) => {
  let createdParent = null;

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
      activities,
      status = "draft",
    } = req.body;

    const validation = validateCommonFields(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    if (!["draft", "published"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid initial event status.",
      });
    }

    if (structure === "standalone") {
      const price = Number(ticketPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid ticket price.",
        });
      }
    }

    if (structure === "multi_activity") {
      const activityValidation = validateActivities(activities);

      if (!activityValidation.valid) {
        return res.status(400).json({
          success: false,
          message: activityValidation.message,
        });
      }
    }

    const parent = new Event({
      title: title.trim(),
      description: description.trim(),
      eventDate,
      venue: venue.trim(),
      ticketPrice:
        structure === "multi_activity" ? 0 : Number(ticketPrice),
      capacity: Number(capacity),
      posterUrl: posterUrl || "",
      category,
      organiserType,
      organiserName: organiserName.trim(),
      structure,
      parentEvent: null,
      status,
    });

    createdParent = await parent.save();

    let createdActivities = [];

    if (structure === "multi_activity") {
      const childDocuments = activities.map((activity) =>
        makeChildData(createdParent, activity)
      );

      createdActivities = await Event.insertMany(childDocuments);
    }

    return res.status(201).json({
      success: true,
      message: "Event created successfully.",
      event: {
        ...createdParent.toObject(),
        activities: createdActivities,
      },
    });
  } catch (error) {
    console.error("Create event error:", error);

    // Attempt cleanup if creating the activities failed.
    if (createdParent) {
      try {
        await Event.deleteMany({ parentEvent: createdParent._id });
        await Event.findByIdAndDelete(createdParent._id);
      } catch (cleanupError) {
        console.error("Event cleanup error:", cleanupError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create event.",
    });
  }
};

// --------------------------------------------------
// GET ALL SECRETARY EVENTS
// --------------------------------------------------

const getSecretaryEvents = async (req, res) => {
  try {
    // Return parent events only. Activities are nested inside them.
    const events = await Event.find({
      parentEvent: null,
    }).sort({ createdAt: -1 });

    const parentIds = events
      .filter((event) => event.structure === "multi_activity")
      .map((event) => event._id);

    const activities = parentIds.length
      ? await Event.find({
          parentEvent: { $in: parentIds },
        }).sort({ createdAt: 1 })
      : [];

    const eventsWithActivities = events.map((event) => {
      const eventObject = event.toObject();

      eventObject.activities =
        event.structure === "multi_activity"
          ? activities
              .filter(
                (activity) =>
                  activity.parentEvent.toString() ===
                  event._id.toString()
              )
              .map((activity) => activity.toObject())
          : [];

      return eventObject;
    });

    return res.status(200).json({
      success: true,
      count: eventsWithActivities.length,
      events: eventsWithActivities,
    });
  } catch (error) {
    console.error("Get secretary events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events.",
    });
  }
};

// --------------------------------------------------
// GET ONE EVENT FOR SECRETARY
// --------------------------------------------------

const getSecretaryEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      parentEvent: null,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const activities =
      event.structure === "multi_activity"
        ? await Event.find({ parentEvent: event._id }).sort({
            createdAt: 1,
          })
        : [];

    return res.status(200).json({
      success: true,
      event: {
        ...event.toObject(),
        activities,
      },
    });
  } catch (error) {
    console.error("Get secretary event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
};

// --------------------------------------------------
// GET ONE PUBLIC EVENT
// --------------------------------------------------

const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      parentEvent: null,
      status: "published",
      eventDate: { $gte: new Date() },
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found or is no longer available.",
      });
    }

    const activities =
      event.structure === "multi_activity"
        ? await Event.find({
            parentEvent: event._id,
            status: "published",
          }).sort({ createdAt: 1 })
        : [];

    return res.status(200).json({
      success: true,
      event: {
        ...event.toObject(),
        activities,
      },
    });
  } catch (error) {
    console.error("Get public event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event.",
    });
  }
};

// --------------------------------------------------
// UPDATE EVENT
// --------------------------------------------------

const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      parentEvent: null,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This event is no longer available.",
      });
    }

    const validation = validateCommonFields(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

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
      activities,
    } = req.body;

    if (structure === "standalone") {
      const price = Number(ticketPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid ticket price.",
        });
      }
    }

    if (structure === "multi_activity") {
      const activityValidation = validateActivities(activities);

      if (!activityValidation.valid) {
        return res.status(400).json({
          success: false,
          message: activityValidation.message,
        });
      }
    }

    // Load existing child activities before changing anything.
    const oldActivities = await Event.find({
      parentEvent: event._id,
    });

    const oldActivityIds = new Set(
      oldActivities.map((activity) => activity._id.toString())
    );

    const submittedActivityIds = new Set(
      structure === "multi_activity"
        ? activities
            .filter((activity) => activity._id)
            .map((activity) => activity._id.toString())
        : []
    );

    // Verify that every submitted activity belongs to this parent.
    for (const activityId of submittedActivityIds) {
      if (!oldActivityIds.has(activityId)) {
        return res.status(400).json({
          success: false,
          message: "An activity does not belong to this parent event.",
        });
      }
    }

    // Determine which old activities are being removed.
    const activitiesToRemove = oldActivities.filter(
      (activity) =>
        !submittedActivityIds.has(activity._id.toString())
    );

    // Never remove an activity that already has registrations.
    const registeredActivity = activitiesToRemove.find(
      (activity) => activity.registeredCount > 0
    );

    if (registeredActivity) {
      return res.status(400).json({
        success: false,
        message: `Cannot remove "${registeredActivity.title}" because it already has registrations.`,
      });
    }

    // Check that the new capacity can accommodate existing registrations.
    const newCapacity = Number(capacity);

    if (structure === "multi_activity") {
      const overCapacityActivity = oldActivities.find(
        (activity) =>
          submittedActivityIds.has(activity._id.toString()) &&
          activity.registeredCount > newCapacity
      );

      if (overCapacityActivity) {
        return res.status(400).json({
          success: false,
          message: `Capacity cannot be lower than existing registrations for "${overCapacityActivity.title}".`,
        });
      }
    } else {
      const registeredActivityCount = oldActivities.reduce(
        (total, activity) => total + activity.registeredCount,
        0
      );

      if (registeredActivityCount > 0) {
        return res.status(400).json({
          success: false,
          message:
            "You cannot change this event to standalone because its activities already have registrations.",
        });
      }

      if (event.registeredCount > newCapacity) {
        return res.status(400).json({
          success: false,
          message:
            "Capacity cannot be lower than the existing registration count.",
        });
      }
    }

    // Update the parent event's shared details.
    event.title = title.trim();
    event.description = description.trim();
    event.eventDate = eventDate;
    event.venue = venue.trim();
    event.ticketPrice =
      structure === "multi_activity" ? 0 : Number(ticketPrice);
    event.capacity = newCapacity;
    event.posterUrl = posterUrl || "";
    event.category = category;
    event.organiserType = organiserType;
    event.organiserName = organiserName.trim();
    event.structure = structure;
    event.parentEvent = null;

    await event.save();

    let updatedActivities = [];

    if (structure === "multi_activity") {
      // Update existing activities or create new ones.
      for (const activity of activities) {
        let existing = null;

        if (activity._id) {
          existing = oldActivities.find(
            (item) =>
              item._id.toString() === activity._id.toString()
          );
        }

        const childData = makeChildData(event, activity);

        // Keep registration counts for existing activities.
        childData.registeredCount = existing
          ? existing.registeredCount
          : 0;

        if (existing) {
          await Event.findByIdAndUpdate(
            existing._id,
            childData,
            {
              new: true,
              runValidators: true,
            }
          );
        } else {
          await Event.create(childData);
        }
      }

      // Delete removed activities after all checks have passed.
      if (activitiesToRemove.length > 0) {
        await Event.deleteMany({
          _id: {
            $in: activitiesToRemove.map((activity) => activity._id),
          },
          parentEvent: event._id,
        });
      }

      updatedActivities = await Event.find({
        parentEvent: event._id,
      }).sort({ createdAt: 1 });
    } else {
      // Switching to standalone: remove old children only after
      // verifying that none of them has registrations.
      await Event.deleteMany({
        parentEvent: event._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event: {
        ...event.toObject(),
        activities: updatedActivities,
      },
    });
  } catch (error) {
    console.error("Update event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event.",
    });
  }
};

// --------------------------------------------------
// PUBLISH EVENT
// --------------------------------------------------

const publishEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      parentEvent: null,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "published") {
      return res.status(400).json({
        success: false,
        message: "This event is already published.",
      });
    }

    if (!validateFutureDate(event.eventDate)) {
      return res.status(400).json({
        success: false,
        message: "Event date must be in the future to publish.",
      });
    }

    event.status = "published";
    await event.save();

    await Event.updateMany(
      { parentEvent: event._id },
      { $set: { status: "published" } }
    );

    return res.status(200).json({
      success: true,
      message: "Event and its activities published successfully.",
    });
  } catch (error) {
    console.error("Publish event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to publish event.",
    });
  }
};

// --------------------------------------------------
// DELETE EVENT (FORMERLY CANCEL)
// --------------------------------------------------

const cancelEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    const event = await Event.findOne({
      _id: id,
      parentEvent: null,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Delete all child activities first.
    await Event.deleteMany({
      parentEvent: event._id,
    });

    // Delete the parent event.
    await Event.findByIdAndDelete(event._id);

    return res.status(200).json({
      success: true,
      message: "Event and all its activities permanently deleted.",
    });
  } catch (error) {
    console.error("Delete event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete event.",
    });
  }
};

// --------------------------------------------------
// EXPORT CONTROLLERS
// --------------------------------------------------

module.exports = {
  createEvent,
  getSecretaryEvents,
  getSecretaryEventById,
  getEventById,
  updateEvent,
  publishEvent,
  cancelEvent,
};
