const Notification = require('../models/Notification');

const createNotification = async ({ recipient, issue = null, message }) => {
  if (!recipient || !message) return null;
  return Notification.create({
    recipient,
    issue,
    message,
  });
};

const createBulkNotifications = async (items = []) => {
  const valid = items.filter((item) => item.recipient && item.message);
  if (valid.length === 0) return [];
  return Notification.insertMany(valid);
};

module.exports = {
  createNotification,
  createBulkNotifications,
};
