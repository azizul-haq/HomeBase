const fs = require('fs');
const path = require('path');
const { supabaseAdmin } = require('../config/supabase');
const { SUPABASE_STORAGE_BUCKET, UPLOAD_DIR, CLIENT_URL } = require('../config/env');

/**
 * Uploads a file buffer or stream to Supabase Storage.
 * Falls back to local disk storage if Supabase credentials are not yet configured.
 *
 * @param {Object} file - Express multer file object
 * @param {string} folder - Destination folder (e.g. 'tenants', 'nid', 'receipts')
 * @returns {Promise<{ url: string, path: string }>}
 */
async function uploadFile(file, folder = 'documents') {
  if (!file) {
    throw new Error('No file provided for upload');
  }

  const timestamp = Date.now();
  const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${folder}/${timestamp}_${sanitizedName}`;

  try {
    // Attempt Supabase Storage upload
    const { data, error } = await supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(filePath, file.buffer || fs.readFileSync(file.path), {
        contentType: file.mimetype,
        upsert: true,
      });

    if (error) {
      console.warn('Supabase storage upload failed, falling back to local:', error.message);
      return saveLocalFile(file, folder);
    }

    // Get public URL
    const { data: publicData } = supabaseAdmin.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return {
      url: publicData.publicUrl,
      path: filePath,
      provider: 'supabase',
    };
  } catch (err) {
    console.warn('Supabase upload exception, saving locally:', err.message);
    return saveLocalFile(file, folder);
  }
}

function saveLocalFile(file, folder) {
  const targetDir = path.join(UPLOAD_DIR, folder);
  try {
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
  } catch (err) {
    console.warn('Could not create targetDir:', err.message);
  }

  const filename = `${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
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
};
