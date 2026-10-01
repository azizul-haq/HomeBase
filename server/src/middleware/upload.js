const multer = require('multer');
const { AppError } = require('./error');

// In-memory storage for immediate streaming to Supabase Storage
const storage = multer.memoryStorage();

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function fileFilter(req, file, cb) {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        `Invalid file type (${file.mimetype}). Allowed types: JPG, PNG, WEBP, and PDF only.`,
        400
      ),
      false
    );
  }
}

const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB limit (BR spec)
  },
  fileFilter,
});

module.exports = upload;
