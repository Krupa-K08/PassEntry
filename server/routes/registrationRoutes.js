const express = require("express");
const router = express.Router();
const {
  protect,
  secretaryOnly,
} = require("../middleware/authMiddleware");

const {
  registerFreeEvent,
  createPaymentOrder,
  verifyPayment,
  paymentFailed,
  getMyRegistrations,
  checkInTicket,
  getEventAttendance,
} = require("../controllers/registrationController");

router.use(protect);

// Student routes
router.post("/free", registerFreeEvent);
router.post("/create-order", createPaymentOrder);
router.post("/verify-payment", verifyPayment);
router.post("/payment-failed", paymentFailed);
router.get("/my", getMyRegistrations);

// Secretary attendance routes
router.post("/check-in", secretaryOnly, checkInTicket);
router.get("/attendance/:eventId", secretaryOnly, getEventAttendance);

module.exports = router;