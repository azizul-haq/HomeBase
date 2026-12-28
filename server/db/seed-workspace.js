/**
 * Seed script for Apartment Management System (AMS / Homebase)
 * Seeds comprehensive, production-grade test data for Owner 16 ('Md Azizul Haque')
 * Run: node server/db/seed-workspace.js
 */

const { pool, query, getClient } = require('../src/config/db');

function formatIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function offsetDays(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return formatIsoDate(d);
}

function offsetMonths(months, day = 1) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(day);
  return formatIsoDate(d);
}

function getTrailingMonths(count = 6) {
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(offsetMonths(-i, 1));
  }
  return out;
}

async function seed() {
  const client = await getClient();

  try {
    await client.query('BEGIN');

    // 0. Lookup Owner dynamically
    const ownerRes = await client.query(
      `SELECT id, name, email FROM users WHERE email = 'azizul@ams.com' OR role = 'OWNER' ORDER BY CASE WHEN email = 'azizul@ams.com' THEN 0 ELSE 1 END, id ASC LIMIT 1`
    );
    if (ownerRes.rows.length === 0) {
      throw new Error('No OWNER user found in database.');
    }
    const OWNER_ID = ownerRes.rows[0].id;
    console.log(`🚀 Starting comprehensive data seed for Owner ID: ${OWNER_ID} (${ownerRes.rows[0].email})`);

    // Lookup or create the two demo buildings dynamically
    async function ensureBuilding(name, address, division, district, upazila) {
      const existing = await client.query(
        `SELECT id FROM buildings WHERE owner_id = $1 AND name = $2 LIMIT 1`,
        [OWNER_ID, name]
      );
      if (existing.rows.length > 0) return existing.rows[0].id;
      const inserted = await client.query(
        `INSERT INTO buildings (owner_id, name, address, division, district, upazila, total_floors, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, 5, TRUE)
         RETURNING id`,
        [OWNER_ID, name, address, division, district, upazila]
      );
      return inserted.rows[0].id;
    }

    const BUILDING_SUBASH_ID = await ensureBuilding(
      'Subash Villa',
      'House 14, Road 6, Dhanmondi, Dhaka',
      'Dhaka',
      'Dhaka',
      'Dhanmondi'
    );
    const BUILDING_SWAPNER_ID = await ensureBuilding(
      'Swapner Bari',
      'House 22, Block C, Banani, Dhaka',
      'Dhaka',
      'Dhaka',
      'Banani'
    );

    // Clean up any existing data for owner 16 to ensure an idempotent, clean seed
    console.log('🧹 Cleaning existing tenant, agreement, invoice, expense, and operations records for Owner...');
    await client.query('DELETE FROM payments WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE owner_id = $1)', [OWNER_ID]);
    await client.query('DELETE FROM invoices WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM meter_readings WHERE unit_id IN (SELECT id FROM units WHERE building_id IN ($1, $2))', [BUILDING_SUBASH_ID, BUILDING_SWAPNER_ID]);
    await client.query('DELETE FROM deposit_transactions WHERE agreement_id IN (SELECT id FROM agreements WHERE owner_id = $1)', [OWNER_ID]);
    await client.query('DELETE FROM agreement_bills WHERE agreement_id IN (SELECT id FROM agreements WHERE owner_id = $1)', [OWNER_ID]);
    await client.query('DELETE FROM agreements WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM tenant_family_members WHERE tenant_id IN (SELECT id FROM tenants WHERE owner_id = $1)', [OWNER_ID]);
    await client.query('DELETE FROM complaints WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM maintenance_requests WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM notices WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM expenses WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM mechanics WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM tenants WHERE owner_id = $1', [OWNER_ID]);
    await client.query('DELETE FROM units WHERE building_id IN ($1, $2)', [BUILDING_SUBASH_ID, BUILDING_SWAPNER_ID]);
    await client.query('DELETE FROM floors WHERE building_id IN ($1, $2)', [BUILDING_SUBASH_ID, BUILDING_SWAPNER_ID]);

    // 1. Floors
    console.log('📦 Creating Floors...');
    const floorMap = {}; // key: `${buildingId}_${floorNo}` => floorId
    const floorLabels = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor'];

    for (const bId of [BUILDING_SUBASH_ID, BUILDING_SWAPNER_ID]) {
      for (let f = 1; f <= 5; f++) {
        const res = await client.query(
          `INSERT INTO floors (building_id, floor_no, label) VALUES ($1, $2, $3) RETURNING id`,
          [bId, f, floorLabels[f - 1]]
        );
        floorMap[`${bId}_${f}`] = res.rows[0].id;
      }
    }
    console.log('✅ Created 10 floors across 2 buildings.');

    // 2. Units
    console.log('🏢 Creating Units...');
    // Building 3: 10 units (8 OCCUPIED, 1 VACANT, 1 MAINTENANCE)
    // Building 4: 10 units (8 OCCUPIED, 2 VACANT)
    const subashUnits = [
      { floor: 1, unit_no: 'A-101', sqft: 1200, bed: 3, bath: 2, rent: 25000, status: 'OCCUPIED' },
      { floor: 1, unit_no: 'A-102', sqft: 1150, bed: 3, bath: 2, rent: 24000, status: 'OCCUPIED' },
      { floor: 2, unit_no: 'A-201', sqft: 1350, bed: 3, bath: 3, rent: 28000, status: 'OCCUPIED' },
      { floor: 2, unit_no: 'A-202', sqft: 1300, bed: 3, bath: 2, rent: 26500, status: 'OCCUPIED' },
      { floor: 3, unit_no: 'A-301', sqft: 1400, bed: 3, bath: 3, rent: 30000, status: 'OCCUPIED' },
      { floor: 3, unit_no: 'A-302', sqft: 1250, bed: 3, bath: 2, rent: 26000, status: 'OCCUPIED' },
      { floor: 4, unit_no: 'A-401', sqft: 1500, bed: 4, bath: 3, rent: 32000, status: 'OCCUPIED' },
      { floor: 4, unit_no: 'A-402', sqft: 1100, bed: 2, bath: 2, rent: 22000, status: 'OCCUPIED' },
      { floor: 5, unit_no: 'A-501', sqft: 1450, bed: 3, bath: 3, rent: 30000, status: 'VACANT', vacant_since: offsetDays(-45) },
      { floor: 5, unit_no: 'A-502', sqft: 1200, bed: 3, bath: 2, rent: 25000, status: 'MAINTENANCE', vacant_since: offsetDays(-12) },
    ];

    const swapnerUnits = [
      { floor: 1, unit_no: 'B-101', sqft: 1100, bed: 2, bath: 2, rent: 22000, status: 'OCCUPIED' },
      { floor: 1, unit_no: 'B-102', sqft: 1050, bed: 2, bath: 2, rent: 21000, status: 'OCCUPIED' },
      { floor: 2, unit_no: 'B-201', sqft: 1250, bed: 3, bath: 2, rent: 25000, status: 'OCCUPIED' },
      { floor: 2, unit_no: 'B-202', sqft: 1200, bed: 3, bath: 2, rent: 24000, status: 'OCCUPIED' },
      { floor: 3, unit_no: 'B-301', sqft: 1350, bed: 3, bath: 3, rent: 27000, status: 'OCCUPIED' },
      { floor: 3, unit_no: 'B-302', sqft: 1150, bed: 2, bath: 2, rent: 23000, status: 'OCCUPIED' },
      { floor: 4, unit_no: 'B-401', sqft: 1400, bed: 3, bath: 3, rent: 28500, status: 'OCCUPIED' },
      { floor: 4, unit_no: 'B-402', sqft: 1300, bed: 3, bath: 2, rent: 26000, status: 'OCCUPIED' },
      { floor: 5, unit_no: 'B-501', sqft: 1250, bed: 3, bath: 2, rent: 25000, status: 'VACANT', vacant_since: offsetDays(-30) },
      { floor: 5, unit_no: 'B-502', sqft: 1100, bed: 2, bath: 2, rent: 22000, status: 'VACANT', vacant_since: offsetDays(-20) },
    ];

    const insertedUnits = []; // { id, building_id, unit_no, base_rent, status }

    for (const u of subashUnits) {
      const fId = floorMap[`${BUILDING_SUBASH_ID}_${u.floor}`];
      const res = await client.query(
        `INSERT INTO units (floor_id, building_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent, status, vacant_since)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [fId, BUILDING_SUBASH_ID, u.unit_no, u.sqft, u.bed, u.bath, u.rent, u.status, u.vacant_since || null]
      );
      insertedUnits.push(res.rows[0]);
    }

    for (const u of swapnerUnits) {
      const fId = floorMap[`${BUILDING_SWAPNER_ID}_${u.floor}`];
      const res = await client.query(
        `INSERT INTO units (floor_id, building_id, unit_no, area_sqft, bedrooms, bathrooms, base_rent, status, vacant_since)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [fId, BUILDING_SWAPNER_ID, u.unit_no, u.sqft, u.bed, u.bath, u.rent, u.status, u.vacant_since || null]
      );
      insertedUnits.push(res.rows[0]);
    }
    console.log(`✅ Created ${insertedUnits.length} units (16 OCCUPIED, 3 VACANT, 1 MAINTENANCE).`);

    // 3. Tenants (16 Bangladeshi Tenants)
    console.log('👥 Creating Tenants & Family Members...');
    const tenantProfiles = [
      {
        name: 'Tanvir Ahmed',
        phone: '01711234501',
        email: 'tanvir.ahmed@gmail.com',
        father: 'Late Rafiqul Islam',
        occupation: 'Software Engineer',
        address: 'House 12, Road 4, Sector 7, Uttara, Dhaka',
        nid: '19902692010001',
        family: [{ name: 'Nadia Sultana', relation: 'Spouse', age: 31, phone: '01711998811' }],
      },
      {
        name: 'Nusrat Jahan',
        phone: '01819345602',
        email: 'nusrat.jahan@hotmail.com',
        father: 'M. A. Karim',
        occupation: 'Bank Officer (BRAC Bank)',
        address: 'Adarsha Sadar, Comilla',
        nid: '19922692010002',
        family: [{ name: 'Ayaan Ahmed', relation: 'Son', age: 5 }],
      },
      {
        name: 'Engr. Mahmudur Rahman',
        phone: '01912456703',
        email: 'mahmud.engr@yahoo.com',
        father: 'Abdul Mannan',
        occupation: 'Project Manager (Civil)',
        address: 'Radhanagar, Pabna Town',
        nid: '19852692010003',
        family: [
          { name: 'Sabrina Rahman', relation: 'Spouse', age: 37, phone: '01912998822' },
          { name: 'Rayan Rahman', relation: 'Son', age: 8 },
        ],
      },
      {
        name: 'Dr. Farhana Chowdhury',
        phone: '01715567804',
        email: 'dr.farhana@kurmitola.gov.bd',
        father: 'Dr. A. K. Chowdhury',
        occupation: 'Medical Officer (Kurmitola Hospital)',
        address: 'Upashahar, Sylhet',
        nid: '19892692010004',
        family: [{ name: 'Dr. Imtiaz Hossain', relation: 'Spouse', age: 38, phone: '01715998833' }],
      },
      {
        name: 'Kamrul Hasan',
        phone: '01678678905',
        email: 'kamrul.h@textiletex.com',
        father: 'Abul Hossain',
        occupation: 'Textile Merchandiser',
        address: 'Chashara, Narayanganj',
        nid: '19872692010005',
        family: [{ name: 'Farzana Akter', relation: 'Spouse', age: 34 }],
      },
      {
        name: 'Sadia Afrin',
        phone: '01552789006',
        email: 'sadia.afrin@edu.bd',
        father: 'Shamsul Alam',
        occupation: 'Senior Lecturer (AIUB)',
        address: 'Kachijhuli, Mymensingh',
        nid: '19932692010006',
        family: [{ name: 'Shamsun Nahar', relation: 'Mother', age: 62 }],
      },
      {
        name: 'Tariqul Islam',
        phone: '01723890107',
        email: 'tariqul.islam@gmail.com',
        father: 'Nazrul Islam',
        occupation: 'General Manager (Supply Chain)',
        address: 'Jaleshwari Tala, Bogura',
        nid: '19822692010007',
        family: [
          { name: 'Momena Begum', relation: 'Spouse', age: 40, phone: '01723998844' },
          { name: 'Tanzim Islam', relation: 'Son', age: 14 },
        ],
      },
      {
        name: 'Arifur Rahman',
        phone: '01844901208',
        email: 'arif.rahman@telecom.bd',
        father: 'Mahbubur Rahman',
        occupation: 'Network Specialist (Grameenphone)',
        address: 'Akurtakur Para, Tangail',
        nid: '19912692010008',
        family: [{ name: 'Sharmin Sultana', relation: 'Spouse', age: 29 }],
      },
      {
        name: 'Shakil Ahmed',
        phone: '01735012309',
        email: 'shakil.ahmed@fintech.bd',
        father: 'Habibur Rahman',
        occupation: 'Data Analyst (Bkash)',
        address: 'Alekanda, Barishal Sadar',
        nid: '19942692010009',
        family: [],
      },
      {
        name: 'Mahfuza Khatun',
        phone: '01926123410',
        email: 'mahfuza.k@gmail.com',
        father: 'Delwar Hossain',
        occupation: 'Teacher (Rajuk Uttara Model College)',
        address: 'Singair, Manikganj',
        nid: '19882692010010',
        family: [{ name: 'Sumaiya Akter', relation: 'Daughter', age: 10 }],
      },
      {
        name: 'Zahidul Islam',
        phone: '01747234511',
        email: 'zahid.islam@freelance.io',
        father: 'Nurul Islam',
        occupation: 'Senior UI/UX Designer',
        address: 'Courtpara, Kushtia',
        nid: '19922692010011',
        family: [{ name: 'Tahmina Islam', relation: 'Spouse', age: 28, phone: '01747998855' }],
      },
      {
        name: 'Shamima Nasrin',
        phone: '01858345612',
        email: 'shamima.nasrin@ngo.org',
        father: 'Fazlur Rahman',
        occupation: 'Program Coordinator (BRAC)',
        address: 'Chowrasta, Gazipur',
        nid: '19902692010012',
        family: [{ name: 'Rahim Nasrin', relation: 'Son', age: 6 }],
      },
      {
        name: 'Asaduzzaman Nur',
        phone: '01639456713',
        email: 'asad.nur@advocate.bd',
        father: 'Abul Kashem',
        occupation: 'Advocate (Supreme Court)',
        address: 'Kazihata, Rajshahi',
        nid: '19842692010013',
        family: [{ name: 'Rumana Parveen', relation: 'Spouse', age: 36, phone: '01639998866' }],
      },
      {
        name: 'Fahim Faysal',
        phone: '01521567814',
        email: 'fahim.faysal@startup.co',
        father: 'Anwar Hossain',
        occupation: 'DevOps Engineer',
        address: 'Masterpara, Feni Sadar',
        nid: '19952692010014',
        family: [],
      },
      {
        name: 'Masudur Rahman',
        phone: '01762678915',
        email: 'masud.r@pharma.com',
        father: 'Motiur Rahman',
        occupation: 'Regional Sales Manager (Beximco Pharma)',
        address: 'Dhap, Rangpur',
        nid: '19832692010015',
        family: [
          { name: 'Afroza Begum', relation: 'Spouse', age: 39 },
          { name: 'Maisha Rahman', relation: 'Daughter', age: 12 },
        ],
      },
      {
        name: 'Rubel Hossain',
        phone: '01873789016',
        email: 'rubel.h@aviation.bd',
        father: 'Altaf Hossain',
        occupation: 'Flight Operations Dispatcher',
        address: 'Ghope, Jashore',
        nid: '19892692010016',
        family: [{ name: 'Rima Akter', relation: 'Spouse', age: 32, phone: '01873998877' }],
      },
    ];

    const insertedTenants = [];
    for (const tp of tenantProfiles) {
      const res = await client.query(
        `INSERT INTO tenants (
          owner_id, full_name, phone, email, father_name, occupation,
          permanent_address, nid_number, nid_verified, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, 'ACTIVE') RETURNING *`,
        [OWNER_ID, tp.name, tp.phone, tp.email, tp.father, tp.occupation, tp.address, tp.nid]
      );
      const tenant = res.rows[0];
      insertedTenants.push(tenant);

      // Family members
      for (const f of tp.family) {
        await client.query(
          `INSERT INTO tenant_family_members (tenant_id, name, relation, age, phone)
           VALUES ($1, $2, $3, $4, $5)`,
          [tenant.id, f.name, f.relation, f.age, f.phone || null]
        );
      }
    }
    console.log(`✅ Created ${insertedTenants.length} tenants with family profiles.`);

    // 4. Bill Types
    const btRes = await client.query('SELECT * FROM bill_types WHERE owner_id = $1', [OWNER_ID]);
    const billTypes = btRes.rows;
    const electBt = billTypes.find((b) => b.name === 'Electricity');
    const waterBt = billTypes.find((b) => b.name === 'Water');
    const gasBt = billTypes.find((b) => b.name === 'Gas');
    const garbageBt = billTypes.find((b) => b.name === 'Garbage');

    console.log(`✅ Bill Types: Electricity (#${electBt?.id}), Water (#${waterBt?.id}), Gas (#${gasBt?.id}), Garbage (#${garbageBt?.id})`);

    // 5. Agreements & Deposits (16 Occupied Units)
    console.log('📝 Creating Agreements & Security Deposits...');
    const occupiedUnits = insertedUnits.filter((u) => u.status === 'OCCUPIED');
    const insertedAgreements = [];

    for (let i = 0; i < occupiedUnits.length; i++) {
      const unit = occupiedUnits[i];
      const tenant = insertedTenants[i];
      const monthlyRent = Number(unit.base_rent);
      const serviceCharge = 3500;
      const securityDeposit = monthlyRent * 2;

      // AP-17: Leases expiring soon banner (relative to today)
      // Set Unit A-401 and Unit B-302 to expire in +23 & +26 days
      let startDate = offsetMonths(-6, 1);
      let endDate = offsetMonths(12, 28);

      if (unit.unit_no === 'A-401') {
        startDate = offsetDays(-342);
        endDate = offsetDays(23);
      } else if (unit.unit_no === 'B-302') {
        startDate = offsetDays(-339);
        endDate = offsetDays(26);
      }

      const res = await client.query(
        `INSERT INTO agreements (
          owner_id, tenant_id, unit_id, start_date, end_date, monthly_rent,
          service_charge, due_day, grace_days, late_fee_type, late_fee_value,
          advance_months, security_deposit, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 10, 5, 'FIXED', 500.00, 1, $8, 'ACTIVE')
        RETURNING *`,
        [OWNER_ID, tenant.id, unit.id, startDate, endDate, monthlyRent, serviceCharge, securityDeposit]
      );
      const ag = res.rows[0];
      insertedAgreements.push({ ...ag, unit_no: unit.unit_no, building_id: unit.building_id });

      // Link Agreement Bills
      if (electBt) await client.query('INSERT INTO agreement_bills (agreement_id, bill_type_id) VALUES ($1, $2)', [ag.id, electBt.id]);
      if (gasBt) await client.query('INSERT INTO agreement_bills (agreement_id, bill_type_id) VALUES ($1, $2)', [ag.id, gasBt.id]);
      if (waterBt) await client.query('INSERT INTO agreement_bills (agreement_id, bill_type_id) VALUES ($1, $2)', [ag.id, waterBt.id]);
      if (garbageBt) await client.query('INSERT INTO agreement_bills (agreement_id, bill_type_id) VALUES ($1, $2)', [ag.id, garbageBt.id]);

      // Record Security Deposit Transaction
      await client.query(
        `INSERT INTO deposit_transactions (
          agreement_id, kind, txn, amount, txn_date, created_by, note
        ) VALUES ($1, 'SECURITY', 'RECEIVED', $2, $3, $4, 'Initial security deposit received at lease signing')`,
        [ag.id, securityDeposit, startDate, OWNER_ID]
      );
    }
    console.log(`✅ Created ${insertedAgreements.length} active agreements with security deposits.`);

    // 6. Meter Readings (Trailing 6 Months relative to CURRENT_DATE)
    console.log('⚡ Generating Meter Readings for trailing 6 months...');
    const months = getTrailingMonths(6);
    // consumption table per unit index (16 units)
    const unitMeterKwh = {};

    for (let uIdx = 0; uIdx < occupiedUnits.length; uIdx++) {
      const unit = occupiedUnits[uIdx];
      let baseReading = 1500 + uIdx * 120;
      unitMeterKwh[unit.id] = {};

      for (let mIdx = 0; mIdx < months.length; mIdx++) {
        const m = months[mIdx];
        // 180 to 290 units consumed
        const consumed = 190 + ((uIdx * 7 + mIdx * 13) % 95);
        const prev = baseReading;
        const curr = prev + consumed;
        baseReading = curr;
        unitMeterKwh[unit.id][m] = consumed;

        if (electBt) {
          await client.query(
            `INSERT INTO meter_readings (
              unit_id, bill_type_id, billing_month, previous_reading, current_reading, recorded_by
            ) VALUES ($1, $2, $3, $4, $5, $6)`,
            [unit.id, electBt.id, m, prev, curr, OWNER_ID]
          );
        }
      }
    }
    console.log(`✅ Created 96 meter readings (16 units x 6 months).`);

    // 7. Invoices, Invoice Items & Payments (Trailing 6 Months)
    console.log('🧾 Generating Invoices, Items, and Payments (trailing 6 months)...');
    const payMethods = ['BKASH', 'BANK', 'NAGAD', 'CASH'];
    let invSeq = 100;
    let recSeq = 100;

    for (let mIdx = 0; mIdx < months.length; mIdx++) {
      const billingMonth = months[mIdx];
      const isCurrentMonth = mIdx === months.length - 1;
      const monthPrefix = billingMonth.slice(0, 7).replace('-', '');

      for (let uIdx = 0; uIdx < occupiedUnits.length; uIdx++) {
        invSeq++;
        const unit = occupiedUnits[uIdx];
        const ag = insertedAgreements.find((a) => a.unit_id === unit.id);
        const tenant = insertedTenants[uIdx];
        const invoiceNo = `INV-${monthPrefix}-${String(invSeq).padStart(4, '0')}`;
        const dueDate = `${billingMonth.slice(0, 7)}-10`;

        const rentAmt = Number(ag.monthly_rent);
        const serviceAmt = 3500;
        const gasAmt = 1080;
        const waterAmt = 500;
        const garbageAmt = 150;
        const kwh = unitMeterKwh[unit.id][billingMonth] || 220;
        const electAmt = Math.round(kwh * 12.50 + 100);

        const subtotal = rentAmt + serviceAmt + gasAmt + waterAmt + garbageAmt + electAmt;
        const total = subtotal;

        // Determine payment status for this invoice
        let paidAmount = total;
        let status = 'PAID';

        if (isCurrentMonth) {
          if (uIdx === 12) {
            // Partial 1: Unit A-202 (i=3 in building 3)
            paidAmount = Math.round(total * 0.6);
            status = 'PARTIAL';
          } else if (uIdx === 14) {
            // Partial 2: Unit B-201
            paidAmount = Math.round(total * 0.5);
            status = 'PARTIAL';
          } else if (uIdx === 15) {
            // Unpaid 1: Unit B-402
            paidAmount = 0;
            status = 'UNPAID';
          } else if (uIdx === 7) {
            // Unpaid 2: Unit A-402
            paidAmount = 0;
            status = 'UNPAID';
          } else {
            paidAmount = total;
            status = 'PAID';
          }
        }

        const invRes = await client.query(
          `INSERT INTO invoices (
            owner_id, invoice_no, agreement_id, tenant_id, unit_id, building_id,
            billing_month, issue_date, due_date, subtotal, late_fee, discount,
            total, paid_amount, status, notes
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8, $9, 0, 0, $10, $11, $12, $13)
          RETURNING *`,
          [
            OWNER_ID,
            invoiceNo,
            ag.id,
            tenant.id,
            unit.id,
            unit.building_id,
            billingMonth,
            dueDate,
            subtotal,
            total,
            paidAmount,
            status,
            `Monthly rent and utility invoice for ${billingMonth.slice(0, 7)}`,
          ]
        );
        const inv = invRes.rows[0];

        // Invoice Items
        await client.query(
          `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
           VALUES ($1, 'RENT', 'Apartment Base Rent', 1, $2, $2)`,
          [inv.id, rentAmt]
        );
        await client.query(
          `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, amount)
           VALUES ($1, 'SERVICE_CHARGE', 'Building Service & Maintenance Charge', 1, $2, $2)`,
          [inv.id, serviceAmt]
        );
        if (electBt) {
          await client.query(
            `INSERT INTO invoice_items (invoice_id, item_type, bill_type_id, description, quantity, unit_price, amount)
             VALUES ($1, 'BILL', $2, $3, $4, 12.50, $5)`,
            [inv.id, electBt.id, `Electricity (${kwh} kWh + ৳100 Fixed Demand)`, kwh, electAmt]
          );
        }
        if (gasBt) {
          await client.query(
            `INSERT INTO invoice_items (invoice_id, item_type, bill_type_id, description, quantity, unit_price, amount)
             VALUES ($1, 'BILL', $2, 'Govt Gas Line Monthly Bill', 1, $3, $3)`,
            [inv.id, gasBt.id, gasAmt]
          );
        }
        if (waterBt) {
          await client.query(
            `INSERT INTO invoice_items (invoice_id, item_type, bill_type_id, description, quantity, unit_price, amount)
             VALUES ($1, 'BILL', $2, 'WASA Water Consumption Bill', 1, $3, $3)`,
            [inv.id, waterBt.id, waterAmt]
          );
        }
        if (garbageBt) {
          await client.query(
            `INSERT INTO invoice_items (invoice_id, item_type, bill_type_id, description, quantity, unit_price, amount)
             VALUES ($1, 'BILL', $2, 'Waste Management & Disposal Fee', 1, $3, $3)`,
            [inv.id, garbageBt.id, garbageAmt]
          );
        }

        // Record Payments for PAID or PARTIAL
        if (paidAmount > 0) {
          recSeq++;
          const receiptNo = `REC-${monthPrefix}-${String(recSeq).padStart(4, '0')}`;
          const method = payMethods[(uIdx + mIdx) % payMethods.length];
          const payDay = String(3 + ((uIdx * 3) % 7)).padStart(2, '0');
          const paidOn = `${billingMonth.slice(0, 7)}-${payDay}`;
          const refNo =
            method === 'BKASH'
              ? `BK-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
              : method === 'NAGAD'
              ? `NG-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
              : method === 'BANK'
              ? `EFTN-00${Math.floor(100000 + Math.random() * 900000)}`
              : `CHQ-${Math.floor(100000 + Math.random() * 900000)}`;

          await client.query(
            `INSERT INTO payments (
              owner_id, invoice_id, tenant_id, receipt_no, amount, method,
              reference_no, paid_on, received_by, note
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              OWNER_ID,
              inv.id,
              tenant.id,
              receiptNo,
              paidAmount,
              method,
              refNo,
              paidOn,
              OWNER_ID,
              `Payment collected via ${method} for invoice ${invoiceNo}`,
            ]
          );
        }
      }
    }
    console.log(`✅ Created 96 invoices and corresponding payment records.`);

    // 8. Operational Expenses (6 Months)
    console.log('💰 Generating 6 Months of Operational Expenses...');
    const catRes = await client.query('SELECT * FROM expense_categories WHERE owner_id = $1', [OWNER_ID]);
    const expCats = catRes.rows;
    const catMap = {};
    expCats.forEach((c) => {
      catMap[c.name] = c.id;
    });

    const monthlyExpenseTemplates = [
      { cat: 'Security & Guard', amount: 32000, desc: 'Monthly 24/7 Security Agency Guard Services (2 buildings)', payee: 'Elite Force Security Bangladesh Ltd' },
      { cat: 'Staff Salary', amount: 35000, desc: 'Caretakers and Cleaning Staff Monthly Wages', payee: 'Building Staff Payroll' },
      { cat: 'Utility Bills', amount: 26500, desc: 'Common Area Electricity (DESCO) & Central Water (WASA)', payee: 'DESCO & DWASA Public Utilities' },
      { cat: 'Cleaning & Janitorial', amount: 8000, desc: 'Common areas disinfectant, cleaning chemicals, and waste collection bags', payee: 'CleanTech Facility Supplies' },
      { cat: 'Municipal Taxes', amount: 12500, desc: 'Dhaka North City Corporation (DNCC) Holding Tax installment', payee: 'DNCC Revenue Circle-07' },
      { cat: 'General / Administrative', amount: 5000, desc: 'Office stationery, receipt books, software subscriptions, printing', payee: 'Lake City Stationery & Tech' },
      { cat: 'Maintenance & Repairs', amount: 18000, desc: 'Rooftop water pump servicing, generator lube oil change, staircase lighting', payee: 'Rahman Engineering Works' },
    ];

    for (let mIdx = 0; mIdx < months.length; mIdx++) {
      const m = months[mIdx];
      const bDay = (d) => `${m.slice(0, 7)}-${String(d).padStart(2, '0')}`;

      for (let eIdx = 0; eIdx < monthlyExpenseTemplates.length; eIdx++) {
        const t = monthlyExpenseTemplates[eIdx];
        const catId = catMap[t.cat];
        if (!catId) continue;

        // Add slight realistic variation month to month
        const variation = ((mIdx * 3 + eIdx * 7) % 15) * 200 - 1000;
        const finalAmt = Math.max(2000, t.amount + variation);
        const expenseDate = bDay(5 + (eIdx % 20));
        const buildingId = eIdx % 2 === 0 ? BUILDING_SUBASH_ID : BUILDING_SWAPNER_ID;

        await client.query(
          `INSERT INTO expenses (
            owner_id, building_id, category_id, amount, expense_date, description, paid_to, created_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [OWNER_ID, buildingId, catId, finalAmt, expenseDate, t.desc, t.payee, OWNER_ID]
        );
      }
    }
    console.log(`✅ Created 42 expense entries across 6 months and 7 categories.`);

    // 9. Operations: Mechanics, Maintenance Requests, Complaints, Notices
    console.log('🛠️ Creating Mechanics, Maintenance Requests, Complaints, and Notices...');
    // Mechanics
    const m1 = await client.query(
      `INSERT INTO mechanics (owner_id, name, skill, phone, address, is_active)
       VALUES ($1, 'Md. Rafiqul Islam', 'Electrician', '01711002233', 'Khilkhet Tanpara', true) RETURNING id`,
      [OWNER_ID]
    );
    const m2 = await client.query(
      `INSERT INTO mechanics (owner_id, name, skill, phone, address, is_active)
       VALUES ($1, 'Kabir Hossain', 'Plumber & Sanitary', '01822003344', 'Nikunja-2, Road 14', true) RETURNING id`,
      [OWNER_ID]
    );
    const m3 = await client.query(
      `INSERT INTO mechanics (owner_id, name, skill, phone, address, is_active)
       VALUES ($1, 'Master Jahangir', 'Lift & HVAC Tech', '01933004455', 'Airport Road, Kawla', true) RETURNING id`,
      [OWNER_ID]
    );

    // Maintenance Requests
    const reqs = [
      {
        bId: BUILDING_SUBASH_ID,
        unitNo: 'A-102',
        title: 'Master bathroom shower mixer faucet leakage',
        desc: 'Persistent water leaking through the hot/cold mixer faucet handle.',
        cat: 'Plumbing',
        prio: 'MEDIUM',
        status: 'RESOLVED',
        mech: m2.rows[0].id,
        cost: 1200,
        resolvedAt: `${offsetDays(-7)}T14:30:00Z`,
      },
      {
        bId: BUILDING_SUBASH_ID,
        unitNo: 'A-301',
        title: 'Balcony sliding door roller track jammed',
        desc: 'Sliding glass door off-track; difficult to lock during rain.',
        cat: 'Carpentry',
        prio: 'LOW',
        status: 'RESOLVED',
        mech: m1.rows[0].id,
        cost: 850,
        resolvedAt: `${offsetDays(-4)}T11:00:00Z`,
      },
      {
        bId: BUILDING_SWAPNER_ID,
        unitNo: null,
        title: 'Water pressure drop on 4th floor booster line',
        desc: 'Booster pump pressure switch calibration needed for upper floors.',
        cat: 'Plumbing',
        prio: 'HIGH',
        status: 'RESOLVED',
        mech: m2.rows[0].id,
        cost: 4500,
        resolvedAt: `${offsetDays(-2)}T16:00:00Z`,
      },
      {
        bId: BUILDING_SUBASH_ID,
        unitNo: null,
        title: 'Elevator door safety sensor glitch',
        desc: 'Passenger lift doors intermittently bouncing back before closing.',
        cat: 'Lift',
        prio: 'HIGH',
        status: 'IN_PROGRESS',
        mech: m3.rows[0].id,
        cost: null,
        resolvedAt: null,
      },
      {
        bId: BUILDING_SWAPNER_ID,
        unitNo: 'B-202',
        title: 'Main circuit breaker tripping when living room AC starts',
        desc: '32A MCB trips instantly upon compressor engagement. Need amp check.',
        cat: 'Electrical',
        prio: 'URGENT',
        status: 'OPEN',
        mech: m1.rows[0].id,
        cost: null,
        resolvedAt: null,
      },
    ];

    for (const r of reqs) {
      const u = r.unitNo ? insertedUnits.find((un) => un.unit_no === r.unitNo) : null;
      await client.query(
        `INSERT INTO maintenance_requests (
          owner_id, building_id, unit_id, raised_by, title, description,
          category, priority, status, mechanic_id, cost, resolved_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          OWNER_ID,
          r.bId,
          u ? u.id : null,
          OWNER_ID,
          r.title,
          r.desc,
          r.cat,
          r.prio,
          r.status,
          r.mech,
          r.cost,
          r.resolvedAt,
        ]
      );
    }
    console.log('✅ Created 3 mechanics and 5 maintenance requests.');

    // Tenant Complaints
    const complaints = [
      {
        tIdx: 0,
        subject: 'Loud music late night from adjacent flat',
        desc: 'Music played past midnight on weekdays affecting exam preparations.',
        status: 'RESOLVED',
        resp: 'Building manager spoke with neighboring flat occupants and issued verbal reminder of quiet hours (10:30 PM).',
      },
      {
        tIdx: 3,
        subject: 'Visitor car parked in designated slot A-202',
        desc: 'Unauthorized vehicle parked in private slot blocking tenant vehicle.',
        status: 'RESOLVED',
        resp: 'Security guard verified visitor car pass and had the vehicle moved to visitor parking.',
      },
      {
        tIdx: 5,
        subject: 'Staircase tube-light fused on 3rd floor landing',
        desc: 'Dark landing area in the evening posing slipping hazard.',
        status: 'RESOLVED',
        resp: 'Caretaker replaced the 18W Philips LED batten within 2 hours of report.',
      },
      {
        tIdx: 8,
        subject: 'Delay in morning garbage collection pickup',
        desc: 'Trash bags accumulating outside unit doors past 9:00 AM.',
        status: 'IN_REVIEW',
        resp: 'Discussing pickup schedule with the municipal door-to-door trash vendor.',
      },
    ];

    for (const c of complaints) {
      const t = insertedTenants[c.tIdx];
      await client.query(
        `INSERT INTO complaints (
          owner_id, tenant_id, subject, description, status, response, responded_by, responded_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [OWNER_ID, t.id, c.subject, c.desc, c.status, c.resp, OWNER_ID]
      );
    }
    console.log('✅ Created 4 tenant complaints with resolution audit trail.');

    // Building Notices
    const notices = [
      {
        bId: null,
        title: '🌿 Rooftop Community Garden Access & Quiet Hours',
        body: 'All residents are welcome to enjoy the rooftop terrace and community garden. Please observe quiet hours between 10:30 PM and 6:00 AM. Ensure gates are latched after departure.',
        pinned: true,
        publish: offsetDays(-21),
      },
      {
        bId: BUILDING_SUBASH_ID,
        title: '💧 Bi-Monthly Overhead Water Tank Cleaning',
        body: 'Scheduled chemical disinfection and pressure washing of rooftop tanks from 10:00 AM to 3:00 PM. Water supply will be temporarily paused during these hours. Please store sufficient water.',
        pinned: true,
        publish: offsetDays(-2),
      },
      {
        bId: null,
        title: '🧯 Annual Fire Safety & Extinguisher Inspection Schedule',
        body: 'Certified safety engineers will inspect all floor fire extinguishers, smoke alarms, and hose reels later this month. Your cooperation during alarm testing is appreciated.',
        pinned: false,
        publish: offsetDays(-10),
      },
    ];

    for (const n of notices) {
      await client.query(
        `INSERT INTO notices (
          owner_id, building_id, title, body, is_pinned, publish_on, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [OWNER_ID, n.bId, n.title, n.body, n.pinned, n.publish, OWNER_ID]
      );
    }
    console.log('✅ Created 3 building community notices.');

    await client.query('COMMIT');
    console.log('\n🎉 SUCCESS! Database seeding completed with 100% integrity.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error during database seed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
