const { query } = require('./src/config/db');
const expensesService = require('./src/modules/expenses/expenses.service');

async function runAP18Tests() {
  console.log('🧪 Starting AP-18 (Expense Tracking & Operations Sync) Verification Test...\n');

  try {
    // 1. Get an existing owner and building
    const bRes = await query(`SELECT id, owner_id FROM buildings LIMIT 1`);
    if (!bRes.rows.length) {
      throw new Error('No buildings found in database.');
    }
    const buildingId = bRes.rows[0].id;
    const ownerId = bRes.rows[0].owner_id;
    console.log(`[1] Using Owner ID: ${ownerId}, Building ID: ${buildingId}`);

    // 2. Test categories auto-seeding
    const categories = await expensesService.getCategories(ownerId);
    console.log(`[2] Retrieved ${categories.length} expense categories:`, categories.map((c) => c.name));
    if (categories.length < 5) {
      throw new Error('Expected default categories to be auto-seeded');
    }
    console.log('✅ Default categories auto-seeding verified.');

    const maintCat = categories.find((c) => c.name.includes('Maintenance')) || categories[0];
    const utilCat = categories.find((c) => c.name.includes('Utility')) || categories[1];

    // 3. Test Category creation
    const customCat = await expensesService.createCategory(ownerId, {
      name: `Test Cat ${Date.now().toString().slice(-4)}`,
    });
    console.log(`[3] Created custom category: "${customCat.name}" (ID: ${customCat.id})`);

    // 4. Test validation: Future expense date rejected
    console.log('[4] Testing future date validation...');
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const futureDateStr = futureDate.toISOString().split('T')[0];

    const { createExpenseSchema } = require('./src/modules/expenses/expenses.schema');
    const futureValidation = createExpenseSchema.safeParse({
      category_id: maintCat.id,
      amount: 1500,
      expense_date: futureDateStr,
    });

    if (futureValidation.success) {
      throw new Error('Schema validation failed: future expense date was accepted!');
    }
    console.log('✅ Future expense date correctly rejected by validation schema.');

    // 5. Test validation: Negative / Zero amount rejected
    const negativeValidation = createExpenseSchema.safeParse({
      category_id: maintCat.id,
      amount: -500,
      expense_date: new Date().toISOString().split('T')[0],
    });
    if (negativeValidation.success) {
      throw new Error('Schema validation failed: negative amount was accepted!');
    }
    console.log('✅ Negative amount correctly rejected by validation schema.');

    // 6. Create valid building operational expense
    const todayStr = new Date().toISOString().split('T')[0];
    const exp1 = await expensesService.createExpense(ownerId, ownerId, {
      category_id: maintCat.id,
      building_id: buildingId,
      amount: 4500,
      expense_date: todayStr,
      description: 'Water pump replacement bearing',
      paid_to: 'Rahim Hardware',
    });
    console.log(`[5] Created Building Expense #${exp1.id}: ৳${exp1.amount} (${exp1.category_name}) for ${exp1.building_name}`);

    // 7. Create corporate / general expense (building_id = null)
    const exp2 = await expensesService.createExpense(ownerId, ownerId, {
      category_id: utilCat.id,
      building_id: null,
      amount: 2500,
      expense_date: todayStr,
      description: 'Office broadband internet',
      paid_to: 'Dot Internet Ltd',
    });
    console.log(`[6] Created Corporate Expense #${exp2.id}: ৳${exp2.amount} (${exp2.category_name}) - General`);

    // 8. Test Maintenance Request Linking & Duplicate Prevention (BR-6.12)
    console.log('[7] Testing maintenance request linking and duplicate prevention...');
    const fakeMaintenanceId = 88888;
    const expMaint = await expensesService.createExpense(ownerId, ownerId, {
      category_id: maintCat.id,
      building_id: buildingId,
      amount: 3200,
      expense_date: todayStr,
      description: 'Resolved electrical wiring short-circuit',
      paid_to: 'Sumon Electrician',
      maintenance_request_id: fakeMaintenanceId,
    });
    console.log(`✅ Maintenance linked expense #${expMaint.id} created.`);

    // Attempt duplicate for same maintenance ticket
    let duplicateRejected = false;
    try {
      await expensesService.createExpense(ownerId, ownerId, {
        category_id: maintCat.id,
        building_id: buildingId,
        amount: 3200,
        expense_date: todayStr,
        description: 'Duplicate attempt for same ticket',
        paid_to: 'Sumon Electrician',
        maintenance_request_id: fakeMaintenanceId,
      });
    } catch (err) {
      if (err.statusCode === 409) {
        duplicateRejected = true;
        console.log(`✅ Duplicate maintenance expense rejected with 409 Conflict: "${err.message}"`);
      }
    }
    if (!duplicateRejected) {
      throw new Error('Duplicate maintenance expense was NOT rejected with 409 Conflict!');
    }

    // 9. Test Expense Summary Aggregation
    const summary = await expensesService.getSummary(ownerId, { from: todayStr, to: todayStr });
    console.log('\n[8] Verified Expense Aggregations:');
    console.log(`   Total Amount: ৳${summary.total_amount}`);
    console.log(`   Total Count: ${summary.total_count}`);
    console.log('   By Category:', summary.by_category.filter((c) => c.total_amount > 0));
    console.log('   By Building:', summary.by_building.filter((b) => b.total_amount > 0));

    if (summary.total_amount < 10200) {
      throw new Error(`Expected at least 10200 in total expenses, got ${summary.total_amount}`);
    }
    console.log('✅ Expense totals aggregated accurately across categories and buildings.');

    // 10. Test category deletion protection when linked to expenses
    let deleteBlocked = false;
    try {
      await expensesService.deleteCategory(maintCat.id, ownerId);
    } catch (err) {
      if (err.statusCode === 400) {
        deleteBlocked = true;
        console.log(`✅ Deleting category with active expenses blocked with 400: "${err.message}"`);
      }
    }
    if (!deleteBlocked) {
      throw new Error('Deleting category with linked expenses was NOT blocked!');
    }

    // Clean up test data
    await query(`DELETE FROM expenses WHERE id IN ($1, $2, $3)`, [exp1.id, exp2.id, expMaint.id]);
    await expensesService.deleteCategory(customCat.id, ownerId);

    console.log('\n🎉 ALL AP-18 VERIFICATION TESTS PASSED SUCCESSFULLY! 🎉\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runAP18Tests();
