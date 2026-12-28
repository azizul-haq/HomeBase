const { supabaseAdmin } = require('../src/config/supabase');
const { query, pool } = require('../src/config/db');

async function provisionDemoAccounts() {
  try {
    const ownerLookup = await query(
      `SELECT id FROM users WHERE email = 'azizul@ams.com' OR role = 'OWNER' ORDER BY CASE WHEN email = 'azizul@ams.com' THEN 0 ELSE 1 END, id ASC LIMIT 1`
    );
    if (ownerLookup.rows.length === 0) {
      throw new Error('No OWNER user found in database to provision demo accounts for.');
    }
    const OWNER_ID = ownerLookup.rows[0].id;
    console.log('Provisioning Manager and Tenant demo users for Owner:', OWNER_ID);
    // 1. Check or create Manager
    let mgrUser = (await query('SELECT * FROM users WHERE email = $1', ['manager.azizul@ams.com'])).rows[0];
    if (!mgrUser) {
      let authId;
      try {
        const { data: authMgr, error: errMgr } = await supabaseAdmin.auth.admin.createUser({
          email: 'manager.azizul@ams.com',
          password: 'Password123!',
          email_confirm: true,
          user_metadata: { full_name: 'Rafiqul Manager', role: 'MANAGER', owner_id: OWNER_ID }
        });
        if (errMgr) throw errMgr;
        authId = authMgr.user.id;
      } catch (e) {
        const list = await supabaseAdmin.auth.admin.listUsers();
        authId = list.data.users.find(u => u.email === 'manager.azizul@ams.com')?.id;
      }

      const dbRes = await query(
        'INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active) VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *',
        [authId, OWNER_ID, 'Rafiqul Manager', 'manager.azizul@ams.com', '01811998877', 'MANAGER']
      );
      mgrUser = dbRes.rows[0];
      console.log('✅ Created manager user:', mgrUser.id);
    } else {
      console.log('ℹ️ Manager user already exists:', mgrUser.id);
    }

    // Assign manager permissions (all 13 delegatable permissions, excluding staff.manage)
    await query('DELETE FROM user_permissions WHERE user_id = $1', [mgrUser.id]);
    const perms = await query('SELECT id FROM permissions WHERE code != $1', ['staff.manage']);
    for (const p of perms.rows) {
      await query('INSERT INTO user_permissions (user_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [mgrUser.id, p.id]);
    }
    console.log('✅ Assigned permissions to manager');

    // 1b. Check or create Maintenance & Field Staff (Sumon Mia)
    let maintUser = (await query('SELECT * FROM users WHERE email = $1', ['maint.azizul@ams.com'])).rows[0];
    if (!maintUser) {
      let authId;
      try {
        const { data: authMaint, error: errMaint } = await supabaseAdmin.auth.admin.createUser({
          email: 'maint.azizul@ams.com',
          password: 'Password123!',
          email_confirm: true,
          user_metadata: { full_name: 'Sumon Mia', role: 'MANAGER', owner_id: OWNER_ID }
        });
        if (errMaint) throw errMaint;
        authId = authMaint.user.id;
      } catch (e) {
        const list = await supabaseAdmin.auth.admin.listUsers();
        authId = list.data.users.find(u => u.email === 'maint.azizul@ams.com')?.id;
      }

      const dbRes = await query(
        'INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active) VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *',
        [authId, OWNER_ID, 'Sumon Mia', 'maint.azizul@ams.com', '01811998866', 'MANAGER']
      );
      maintUser = dbRes.rows[0];
      console.log('✅ Created maintenance staff user:', maintUser.id);
    } else {
      if (Number(maintUser.owner_id) !== Number(OWNER_ID)) {
        await query('UPDATE users SET owner_id = $1, role = $2, is_active = true WHERE id = $3', [OWNER_ID, 'MANAGER', maintUser.id]);
        maintUser.owner_id = OWNER_ID;
      }
      console.log('ℹ️ Maintenance staff user already exists:', maintUser.id, '(owner_id:', maintUser.owner_id + ')');
    }

    // Strictly reset & assign ONLY Maintenance & Field Staff permissions
    const maintPermCodes = ['maintenance.manage', 'complaint.manage', 'notice.manage'];
    await query('DELETE FROM user_permissions WHERE user_id = $1', [maintUser.id]);
    const maintPerms = await query('SELECT id FROM permissions WHERE code = ANY($1)', [maintPermCodes]);
    for (const p of maintPerms.rows) {
      await query('INSERT INTO user_permissions (user_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [maintUser.id, p.id]);
    }
    console.log('✅ Assigned strictly Maintenance Staff permissions:', maintPermCodes.join(', '));

    // 2. Check or create Tenant (Tanvir Ahmed)
    let tUser = (await query('SELECT * FROM users WHERE email = $1', ['tanvir.ahmed@ams.com'])).rows[0];
    if (!tUser) {
      let authId;
      try {
        const { data: authTen, error: errTen } = await supabaseAdmin.auth.admin.createUser({
          email: 'tanvir.ahmed@ams.com',
          password: 'Password123!',
          email_confirm: true,
          user_metadata: { full_name: 'Tanvir Ahmed', role: 'TENANT', owner_id: OWNER_ID }
        });
        if (errTen) throw errTen;
        authId = authTen.user.id;
      } catch (e) {
        const list = await supabaseAdmin.auth.admin.listUsers();
        authId = list.data.users.find(u => u.email === 'tanvir.ahmed@ams.com')?.id;
      }

      const dbRes = await query(
        'INSERT INTO users (auth_user_id, owner_id, name, email, phone, role, is_active) VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *',
        [authId, OWNER_ID, 'Tanvir Ahmed', 'tanvir.ahmed@ams.com', '01711234501', 'TENANT']
      );
      tUser = dbRes.rows[0];
      console.log('✅ Created tenant user:', tUser.id);
    } else {
      console.log('ℹ️ Tenant user already exists:', tUser.id);
    }

    // Link tenant in tenants table
    await query('UPDATE tenants SET user_id = $1 WHERE nid_number = $2', [tUser.id, '19902692010001']);
    console.log('✅ Linked tenant user to tenant Tanvir Ahmed (Unit A-101)');

    console.log('🎉 Done provisioning demo users.');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

provisionDemoAccounts();
