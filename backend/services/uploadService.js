const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const uploadBufferToCloudinary = (buffer, folder = 'smart-city-reporter') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });

const saveBufferLocally = async (file) => {
  await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: `local/${filename}`,
  };
};

const uploadImages = async (files = [], folder = 'smart-city-reporter/issues') => {
  if (!files || files.length === 0) return [];

  if (isCloudinaryConfigured()) {
    const results = [];
    for (const file of files) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, folder);
      results.push(uploaded);
    }
    return results;
  }

  if (process.env.REQUIRE_CLOUDINARY === 'true') {
    throw new ApiError(
      500,
      'Cloudinary credentials are required for image uploads in this environment.'
    );
  }

  const localResults = [];
  for (const file of files) {
    const saved = await saveBufferLocally(file);
    localResults.push(saved);
  }
  return localResults;
};

module.exports = { uploadImages };
