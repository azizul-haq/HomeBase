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

const allowedImageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

function imageOnlyFilter(req, file, cb) {
  if (allowedImageMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        `Invalid image type (${file.mimetype}). Allowed types: JPG, PNG, and WEBP only.`,
        400
      ),
      false
    );
  }
}

const profilePhotoUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit for profile photos
  },
  fileFilter: imageOnlyFilter,
});

upload.profilePhoto = profilePhotoUpload;

module.exports = upload;
