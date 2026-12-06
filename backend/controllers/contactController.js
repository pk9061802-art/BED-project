const ContactMessage = require('../models/ContactMessage');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/contact (Public)
const submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) {
    throw new ApiError(400, 'Name, email, subject, and message are required.');
  }

  const contact = await ContactMessage.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    subject: String(subject).trim(),
    message: String(message).trim(),
  });

  res.status(201).json({
    success: true,
    message: 'Your inquiry has been received. Our civic support desk will respond shortly.',
    contact,
  });
});

// GET /api/contact (Admin only)
const getContactMessages = asyncHandler(async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100);
  res.status(200).json({
    success: true,
    messages,
  });
});

// PATCH /api/contact/:id/reviewed (Admin only)
const markContactReviewed = asyncHandler(async (req, res) => {
  const contact = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { status: 'Reviewed' },
    { new: true }
  );
  if (!contact) {
    throw new ApiError(404, 'Contact inquiry not found.');
  }
  res.status(200).json({
    success: true,
    contact,
  });
});

module.exports = {
  submitContactMessage,
  getContactMessages,
  markContactReviewed,
};
