// ==========================================
// FILE: backend/src/migrations/fix-enums.js
// Run this ONCE to fix ENUM conflicts
// ==========================================
const sequelize = require('../config/database');

async function fixEnums() {
  console.log('🔧 Starting ENUM migration...');
  
  try {
    // Step 1: Drop default value for status column
    console.log('Step 1: Dropping default value for status...');
    await sequelize.query(`
      ALTER TABLE orders 
      ALTER COLUMN status DROP DEFAULT;
    `);

    // Step 2: Convert status column to VARCHAR temporarily
    console.log('Step 2: Converting status to VARCHAR...');
    await sequelize.query(`
      ALTER TABLE orders 
      ALTER COLUMN status TYPE VARCHAR(50);
    `);

    // Step 3: Drop old ENUM types
    console.log('Step 3: Dropping old ENUM types...');
    await sequelize.query(`
      DROP TYPE IF EXISTS order_status_enum CASCADE;
      DROP TYPE IF EXISTS "enum_orders_status" CASCADE;
      DROP TYPE IF EXISTS "enum_orders_paymentMethod" CASCADE;
      DROP TYPE IF EXISTS "enum_orders_returnStatus" CASCADE;
    `);

    // Step 4: Check if paymentMethod column exists
    console.log('Step 4: Checking payment method column...');
    const [columns] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='orders' 
      AND column_name IN ('paymentMethod', 'payment_method');
    `);

    if (columns.length === 0) {
      console.log('Step 4a: paymentMethod column does not exist yet - will be created by sync');
    } else {
      const columnName = columns[0].column_name;
      console.log(`Step 4b: Found column: ${columnName}, updating NULL values...`);
      
      // Update NULL values
      await sequelize.query(`
        UPDATE orders 
        SET "${columnName}" = 'cash_on_delivery' 
        WHERE "${columnName}" IS NULL;
      `);

      // Drop default if exists
      await sequelize.query(`
        ALTER TABLE orders 
        ALTER COLUMN "${columnName}" DROP DEFAULT;
      `).catch(() => console.log('No default to drop'));

      // Convert to VARCHAR if not already
      console.log(`Step 4c: Converting ${columnName} to VARCHAR...`);
      await sequelize.query(`
        ALTER TABLE orders 
        ALTER COLUMN "${columnName}" TYPE VARCHAR(50);
      `);
    }

    // Step 5: Check and fix returnStatus column if it exists
    console.log('Step 5: Checking return status column...');
    const [returnStatusCols] = await sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='orders' 
      AND column_name IN ('returnStatus', 'return_status');
    `);

    if (returnStatusCols.length > 0) {
      const returnColName = returnStatusCols[0].column_name;
      console.log(`Step 5a: Converting ${returnColName} to VARCHAR...`);
      
      // Drop default if exists
      await sequelize.query(`
        ALTER TABLE orders 
        ALTER COLUMN "${returnColName}" DROP DEFAULT;
      `).catch(() => console.log('No default to drop'));

      await sequelize.query(`
        ALTER TABLE orders 
        ALTER COLUMN "${returnColName}" TYPE VARCHAR(50);
      `);
    }

    console.log('✅ ENUM migration completed successfully!');
    console.log('👉 Now restart your server with: npm run dev');
    process.exit(0);

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

fixEnums();