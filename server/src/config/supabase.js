const { createClient } = require('@supabase/supabase-js');
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY } = require('./env');

if (!SUPABASE_URL) {
  console.warn('⚠️ Warning: SUPABASE_URL is not set in environment or .env');
}

// Admin client for backend operations (user provisioning, storage management, token verification)
const supabaseAdmin = createClient(
  SUPABASE_URL || 'https://exhlclppqeyarzuzygvr.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Standard client for public or scoped operations
const supabase = createClient(
  SUPABASE_URL || 'https://exhlclppqeyarzuzygvr.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder-key'
);

module.exports = {
  supabase,
  supabaseAdmin,
};
