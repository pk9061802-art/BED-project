const crypto = require('crypto');

const generateTrackingId = () => {
  const year = new Date().getFullYear();
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SCR-${year}-${randomCode}`;
};

module.exports = { generateTrackingId };
