const fs = require('fs');
const path = require('path');
const { supabaseAdmin } = require('../config/supabase');
const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_ANON_KEY,
  SUPABASE_STORAGE_BUCKET,
  UPLOAD_DIR,
  NODE_ENV,
} = require('../config/env');
const { AppError } = require('../middleware/error');

function isServerlessOrProduction() {
  return (
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production' ||
    NODE_ENV === 'production'
  );
}

function isSupabaseStorageConfigured() {
  const key = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY || '';
  return Boolean(SUPABASE_URL && key && key !== 'placeholder-key');
}

/**
 * Uploads a file buffer or stream to Supabase Storage.
 * In local development only, falls back to local disk storage if Supabase fails.
 * In Vercel / production, throws a clear error instead of writing to ephemeral disk.
 *
 * @param {Object} file - Express multer file object
 * @param {string} folder - Destination folder (e.g. 'tenants', 'tenant-nid', 'tenant-photos')
 * @returns {Promise<{ url: string, path: string, provider: string }>}
 */
async function uploadFile(file, folder = 'documents') {
  if (!file) {
    throw new AppError('No file provided for upload', 400);
  }

  const timestamp = Date.now();
  const sanitizedName = String(file.originalname || 'file').replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${folder}/${timestamp}_${sanitizedName}`;
  const fileBuffer = file.buffer || (file.path ? fs.readFileSync(file.path) : null);

  if (!fileBuffer) {
    throw new AppError('Uploaded file content is empty or unreadable', 400);
  }

  if (!isSupabaseStorageConfigured()) {
    if (isServerlessOrProduction()) {
      console.error('[Storage] Supabase Storage is not configured in production/Vercel.');
      throw new AppError(
        'Cloud storage is not configured for production uploads. Please contact your administrator.',
        500
      );
    }
    console.warn('[Storage] Supabase credentials not configured; saving locally (dev only).');
    return saveLocalFile(file, folder);
  }

  try {
    const { error } = await supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, fileBuffer, {
        contentType: file.mimetype,
        upsert: true,
      });

    if (error) {
      if (isServerlessOrProduction()) {
        console.error('[Storage] Supabase upload failed in production:', error.message);
        throw new AppError(
          `Failed to upload file to cloud storage: ${error.message || 'storage service error'}`,
          502
        );
      }
      console.warn('[Storage] Supabase storage upload failed, falling back to local (dev only):', error.message);
      return saveLocalFile(file, folder);
    }

    const { data: publicData } = supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return {
      url: publicData.publicUrl,
      path: filePath,
      provider: 'supabase',
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (isServerlessOrProduction()) {
      console.error('[Storage] Supabase upload exception in production:', err.message);
      throw new AppError(
        'Failed to upload file to cloud storage. Please try again later.',
        502
      );
    }
    console.warn('[Storage] Supabase upload exception, saving locally (dev only):', err.message);
    return saveLocalFile(file, folder);
  }
}

/**
 * Generates a short-lived signed URL for private Supabase Storage objects.
 * Gracefully passes through already-public HTTPS URLs and local /uploads paths
 * so existing seeded or uploaded records continue working seamlessly.
 *
 * @param {string|null} pathOrUrl - Storage object path or full URL
 * @param {number} expiresInSeconds - URL validity window (default: 300s)
 * @returns {Promise<string|null>}
 */
async function getSignedFileUrl(pathOrUrl, expiresInSeconds = 300) {
  if (!pathOrUrl) return null;
  const raw = String(pathOrUrl).trim();
  if (!raw) return null;

  // Local dev path pass-through
  if (raw.startsWith('/uploads/')) {
    return raw;
  }

  // Full HTTP(S) URL handling
  if (/^https?:\/\//i.test(raw)) {
    const authMatch = raw.match(/\/storage\/v1\/object\/authenticated\/([^/]+)\/(.+)$/);
    if (authMatch && isSupabaseStorageConfigured()) {
      const [, bucket, encodedPath] = authMatch;
      const objectPath = decodeURIComponent(encodedPath.split('?')[0]);
      try {
        const { data, error } = await supabaseAdmin.storage
          .from(bucket)
          .createSignedUrl(objectPath, expiresInSeconds);
        if (!error && data?.signedUrl) {
          return data.signedUrl;
        }
      } catch (err) {
        console.warn('[Storage] Failed to sign authenticated URL:', err.message);
      }
    }
    // Pass through already-public Supabase or external URLs unchanged
    return raw;
  }

  // Raw bucket object path (e.g. "tenant-nid/12345_id.png")
  if (!isSupabaseStorageConfigured()) {
    return raw;
  }

  try {
    const { data, error } = await supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .createSignedUrl(raw, expiresInSeconds);

    if (!error && data?.signedUrl) {
      return data.signedUrl;
    }

    if (error) {
      console.warn('[Storage] createSignedUrl failed, falling back to public URL:', error.message);
    }
    const { data: publicData } = supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(raw);
    return publicData?.publicUrl || raw;
  } catch (err) {
    console.warn('[Storage] Exception while generating signed URL:', err.message);
    return raw;
  }
}

function saveLocalFile(file, folder) {
  const targetDir = path.join(UPLOAD_DIR, folder);
  try {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
  } catch (err) {
    console.warn('[Storage] Could not create targetDir:', err.message);
  }

  const filename = `${Date.now()}_${String(file.originalname || 'file').replace(/[^a-zA-Z0-9.-]/g, '_')}`;
  const targetPath = path.join(targetDir, filename);

  if (file.buffer) {
    fs.writeFileSync(targetPath, file.buffer);
  } else if (file.path && file.path !== targetPath) {
    fs.copyFileSync(file.path, targetPath);
  }

  return {
    url: `/uploads/${folder}/${filename}`,
    path: targetPath,
    provider: 'local',
  };
}

module.exports = {
  uploadFile,
  getSignedFileUrl,
  isServerlessOrProduction,
};
