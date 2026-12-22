/**
 * Seeds 5 verified BetterAuth operator accounts and 38 harvest batches.
 *
 *   1. Signs each operator up through BetterAuth's official HTTP endpoint
 *      (`POST /api/auth/sign-up/email` on the Next.js app) so the password
 *      hash matches BetterAuth 100% and login works immediately.
 *   2. Promotes the user in MongoDB: role "operator", isVerified true,
 *      isBlocked false, plus farmName/district.
 *   3. Inserts realistic open batches built from the ACTIVE crops master data.
 *
 * Idempotent: existing users are only re-promoted (no duplicate sign-up), and
 * a batch is skipped when the same title + operatorEmail already exists.
 *
 * Run (with the client dev server up on :3000, or AUTH_BASE_URL set):
 *   npx tsx scripts/seedOperatorsAndBatches.ts
 */
import { db, disconnectFromMongoDB } from '../src/config/db.ts';
import type { CropDocument } from '../src/modules/crops/crop.model.ts';
import type { BatchDocument } from '../src/modules/batches/batch.model.ts';
import type { UserDocument } from '../src/modules/users/user.model.ts';

const AUTH_BASE_URL = (process.env.AUTH_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

type BatchPlan = {
  cropName: string;
  totalKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  harvestInDays: number;
};

type OperatorSeed = {
  name: string;
  email: string;
  password: string;
  farmName: string;
  district: string;
  batches: BatchPlan[];
};

const OPERATORS: OperatorSeed[] = [
  {
    name: 'Rahman Agro',
    email: 'krishihaat@operator1.com',
    password: 'Abcdefghi',
    farmName: 'Green Valley Farms',
    district: 'Bogura',
    batches: [
      { cropName: 'Bogura Potato', totalKg: 400, pricePerKg: 38, minOrderKg: 10, deliveryCharge: 70, harvestInDays: 12 },
      { cropName: 'Carrot', totalKg: 250, pricePerKg: 65, minOrderKg: 10, deliveryCharge: 80, harvestInDays: 20 },
      { cropName: 'Cauliflower', totalKg: 300, pricePerKg: 45, minOrderKg: 10, deliveryCharge: 70, harvestInDays: 9 },
      { cropName: 'Onion', totalKg: 350, pricePerKg: 58, minOrderKg: 10, deliveryCharge: 75, harvestInDays: 30 },
      { cropName: 'Garlic', totalKg: 180, pricePerKg: 140, minOrderKg: 5, deliveryCharge: 90, harvestInDays: 40 },
      { cropName: 'Turmeric', totalKg: 220, pricePerKg: 130, minOrderKg: 5, deliveryCharge: 90, harvestInDays: 48 },
      { cropName: 'Wheat', totalKg: 450, pricePerKg: 72, minOrderKg: 20, deliveryCharge: 80, harvestInDays: 55 },
      { cropName: 'Mustard Seed', totalKg: 200, pricePerKg: 115, minOrderKg: 10, deliveryCharge: 85, harvestInDays: 25 },
    ],
  },
  {
    name: 'Karim Harvest',
    email: 'krishihaat@operator2.com',
    password: 'Abcdefghi',
    farmName: 'Rajshahi Mango Growers',
    district: 'Rajshahi',
    batches: [
      { cropName: 'Himsagar Mango', totalKg: 300, pricePerKg: 420, minOrderKg: 10, deliveryCharge: 120, harvestInDays: 45 },
      { cropName: 'Langra Mango', totalKg: 280, pricePerKg: 380, minOrderKg: 10, deliveryCharge: 120, harvestInDays: 52 },
      { cropName: 'Fazli Mango', totalKg: 350, pricePerKg: 300, minOrderKg: 10, deliveryCharge: 110, harvestInDays: 58 },
      { cropName: 'Amrapali Mango', totalKg: 240, pricePerKg: 450, minOrderKg: 5, deliveryCharge: 120, harvestInDays: 38 },
      { cropName: 'Bombai Lychee', totalKg: 200, pricePerKg: 520, minOrderKg: 5, deliveryCharge: 130, harvestInDays: 33 },
      { cropName: 'China 3 Lychee', totalKg: 180, pricePerKg: 480, minOrderKg: 5, deliveryCharge: 130, harvestInDays: 27 },
      { cropName: 'Jackfruit', totalKg: 150, pricePerKg: 160, minOrderKg: 10, deliveryCharge: 100, harvestInDays: 22 },
      { cropName: 'Pineapple', totalKg: 260, pricePerKg: 145, minOrderKg: 10, deliveryCharge: 100, harvestInDays: 15 },
    ],
  },
  {
    name: 'Fatema Fresh',
    email: 'krishihaat@operator3.com',
    password: 'Abcdefghi',
    farmName: 'Meghna Agro Collective',
    district: 'Cumilla',
    batches: [
      { cropName: 'Tomato', totalKg: 320, pricePerKg: 78, minOrderKg: 10, deliveryCharge: 70, harvestInDays: 10 },
      { cropName: 'Brinjal', totalKg: 280, pricePerKg: 55, minOrderKg: 10, deliveryCharge: 65, harvestInDays: 16 },
      { cropName: 'Cabbage', totalKg: 340, pricePerKg: 42, minOrderKg: 10, deliveryCharge: 70, harvestInDays: 13 },
      { cropName: "Lady's Finger", totalKg: 210, pricePerKg: 70, minOrderKg: 5, deliveryCharge: 70, harvestInDays: 19 },
      { cropName: 'Miniket Rice', totalKg: 480, pricePerKg: 88, minOrderKg: 20, deliveryCharge: 90, harvestInDays: 35 },
      { cropName: 'Najirshail Rice', totalKg: 440, pricePerKg: 95, minOrderKg: 20, deliveryCharge: 90, harvestInDays: 44 },
      { cropName: 'Chinigura Rice', totalKg: 380, pricePerKg: 125, minOrderKg: 10, deliveryCharge: 95, harvestInDays: 53 },
    ],
  },
  {
    name: 'Hasan Organics',
    email: 'krishihaat@operator4.com',
    password: 'Abcdefghi',
    farmName: 'Padma Fisheries & Farm',
    district: 'Munshiganj',
    batches: [
      { cropName: 'Hilsha', totalKg: 150, pricePerKg: 780, minOrderKg: 5, deliveryCharge: 140, harvestInDays: 11 },
      { cropName: 'Rui', totalKg: 260, pricePerKg: 420, minOrderKg: 10, deliveryCharge: 110, harvestInDays: 17 },
      { cropName: 'Katla', totalKg: 230, pricePerKg: 460, minOrderKg: 10, deliveryCharge: 110, harvestInDays: 24 },
      { cropName: 'Pangas', totalKg: 300, pricePerKg: 290, minOrderKg: 10, deliveryCharge: 100, harvestInDays: 14 },
      { cropName: 'Tilapia', totalKg: 280, pricePerKg: 340, minOrderKg: 10, deliveryCharge: 100, harvestInDays: 21 },
      { cropName: 'Pabda', totalKg: 140, pricePerKg: 520, minOrderKg: 5, deliveryCharge: 120, harvestInDays: 29 },
      { cropName: 'Golda Shrimp', totalKg: 120, pricePerKg: 950, minOrderKg: 5, deliveryCharge: 150, harvestInDays: 36 },
    ],
  },
  {
    name: 'Nadia Pure',
    email: 'krishihaat@operator5.com',
    password: 'Abcdefghi',
    farmName: 'Sundarban Nature Mart',
    district: 'Khulna',
    batches: [
      { cropName: 'Sundarban Raw Honey', totalKg: 160, pricePerKg: 880, minOrderKg: 5, deliveryCharge: 130, harvestInDays: 26 },
      { cropName: 'Mustard Flower Honey', totalKg: 140, pricePerKg: 720, minOrderKg: 5, deliveryCharge: 120, harvestInDays: 34 },
      { cropName: 'Pure Cow Ghee', totalKg: 120, pricePerKg: 1250, minOrderKg: 5, deliveryCharge: 140, harvestInDays: 42 },
      { cropName: 'Bogura Red Chili', totalKg: 200, pricePerKg: 260, minOrderKg: 10, deliveryCharge: 95, harvestInDays: 18 },
      { cropName: 'Ginger', totalKg: 240, pricePerKg: 190, minOrderKg: 10, deliveryCharge: 85, harvestInDays: 23 },
      { cropName: 'Cucumber', totalKg: 300, pricePerKg: 52, minOrderKg: 10, deliveryCharge: 70, harvestInDays: 8 },
      { cropName: 'Watermelon', totalKg: 350, pricePerKg: 48, minOrderKg: 10, deliveryCharge: 75, harvestInDays: 31 },
      { cropName: 'Banana', totalKg: 400, pricePerKg: 130, minOrderKg: 10, deliveryCharge: 80, harvestInDays: 37 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Step 1 — sign up through BetterAuth, then promote in MongoDB
// ---------------------------------------------------------------------------

async function ensureOperator(op: OperatorSeed): Promise<'created' | 'existing'> {
  const users = db.collection<UserDocument>('user');
  const existing = await users.findOne({ email: op.email });

  if (!existing) {
    // Official BetterAuth sign-up → its own scrypt hash, session, etc.
    // undici's fetch sends `Origin: null`, which BetterAuth rejects (403), so
    // the trusted dev origin is set explicitly.
    const response = await fetch(`${AUTH_BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: AUTH_BASE_URL,
      },
      body: JSON.stringify({
        name: op.name,
        email: op.email,
        password: op.password,
        role: 'operator',
        district: op.district,
        farmName: op.farmName,
      }),
    });
    const body = (await response.json().catch(() => null)) as
      | { token?: string; data?: { token?: string }; message?: string; error?: { message?: string } }
      | null;

    const token = body?.token ?? body?.data?.token;
    if (!response.ok || !token) {
      throw new Error(
        `Sign-up failed for ${op.email}: ${body?.message ?? body?.error?.message ?? `HTTP ${response.status}`}`
      );
    }
    console.log(`  created user ${op.email}`);
  }

  // Promote (idempotent): `isVerified` is input:false in BetterAuth and
  // `isBlocked` isn't an auth field at all, so both live only in MongoDB.
  await users.updateOne(
    { email: op.email },
    {
      $set: {
        role: 'operator',
        isVerified: true,
        isBlocked: false,
        farmName: op.farmName,
        district: op.district,
        updatedAt: new Date(),
      },
    },
  );

  return existing ? 'existing' : 'created';
}

// ---------------------------------------------------------------------------
// Step 2 — batches built from the active crop master data
// ---------------------------------------------------------------------------

async function seedBatches(): Promise<{ created: number; skipped: number; missingCrops: string[] }> {
  const crops = db.collection<CropDocument>('crops');
  const batches = db.collection<BatchDocument>('batches');

  // Only isActive:true master data may become batches (same rule as the service).
  const activeCrops = await crops.find({ isActive: true }).toArray();
  const cropByName = new Map(activeCrops.map((crop) => [crop.name.trim().toLowerCase(), crop]));

  let created = 0;
  let skipped = 0;
  const missingCrops: string[] = [];

  for (const op of OPERATORS) {
    for (const plan of op.batches) {
      const crop = cropByName.get(plan.cropName.trim().toLowerCase());
      if (!crop) {
        missingCrops.push(`${op.email}: ${plan.cropName}`);
        continue;
      }

      // Idempotency key: same title + same operator = already seeded.
      const title = `${crop.name} — ${op.farmName} Harvest`;
      const existing = await batches.findOne({ title, operatorEmail: op.email });
      if (existing) {
        skipped += 1;
        continue;
      }

      const harvestDate = new Date(Date.now() + plan.harvestInDays * 24 * 60 * 60 * 1000);
      const now = new Date();

      await batches.insertOne({
        cropId: crop._id,
        cropName: crop.name,
        category: crop.category,
        title,
        description: `${crop.description ?? `Fresh ${crop.name.toLowerCase()}.`} Harvested at ${op.farmName} in ${op.district}, sorted and packed within a day of cutting.`,
        ...(crop.image !== undefined ? { image: crop.image } : {}),
        district: op.district,
        harvestDate,
        totalKg: plan.totalKg,
        availableKg: plan.totalKg,
        pricePerKg: plan.pricePerKg,
        minOrderKg: plan.minOrderKg,
        deliveryCharge: plan.deliveryCharge,
        status: 'open',
        operatorName: op.name,
        operatorEmail: op.email,
        farmName: op.farmName,
        createdAt: now,
        updatedAt: now,
      });
      created += 1;
    }
  }

  return { created, skipped, missingCrops };
}

// ---------------------------------------------------------------------------
// Step 4 — prove BetterAuth accepts the seeded credentials
// ---------------------------------------------------------------------------

async function verifyLogin(op: OperatorSeed): Promise<boolean> {
  const response = await fetch(`${AUTH_BASE_URL}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: AUTH_BASE_URL,
    },
    body: JSON.stringify({ email: op.email, password: op.password }),
  });
  const body = (await response.json().catch(() => null)) as
    | { token?: string; data?: { token?: string }; message?: string; error?: { message?: string } }
    | null;

  const token = body?.token ?? body?.data?.token;
  if (!response.ok || !token) {
    console.warn(`  login response: ${body?.message ?? body?.error?.message ?? `HTTP ${response.status}`}`);
  }
  return response.ok && Boolean(token);
}

// ---------------------------------------------------------------------------

async function run(): Promise<void> {
  let loginFailed = false;

  console.log('--- Step 1: operator accounts (BetterAuth sign-up) ---');
  for (const op of OPERATORS) {
    const state = await ensureOperator(op);
    console.log(`  ${state === 'created' ? 'created' : 'kept   '} ${op.email} (${op.farmName}, ${op.district})`);
  }

  console.log('--- Step 2: harvest batches (active crops) ---');
  const { created, skipped, missingCrops } = await seedBatches();
  if (missingCrops.length > 0) {
    console.warn('  WARNING — inactive/missing crops skipped:');
    for (const entry of missingCrops) console.warn(`    ${entry}`);
  }
  console.log(`  batches created: ${created}, skipped (already existed): ${skipped}`);

  // Summary straight from the database.
  const userCount = await db.collection('user').countDocuments({ email: /^krishihaat@operator[1-5]\.com$/ });
  const verifiedCount = await db.collection('user').countDocuments({
    email: /^krishihaat@operator[1-5]\.com$/,
    role: 'operator',
    isVerified: true,
  });
  const batchCount = await db.collection('batches').countDocuments({
    operatorEmail: /^krishihaat@operator[1-5]\.com$/,
  });
  const openCount = await db.collection('batches').countDocuments({
    operatorEmail: /^krishihaat@operator[1-5]\.com$/,
    status: 'open',
  });
  const totalBatches = await db.collection('batches').countDocuments();

  console.log('--- Summary ---');
  console.log(`  operators: ${userCount} found, ${verifiedCount} verified (role=operator, isVerified=true)`);
  console.log(`  batches for seeded operators: ${batchCount} (${openCount} open) | all batches in DB: ${totalBatches}`);

  console.log('--- Step 4: login check ---');
  const ok = await verifyLogin(OPERATORS[0]);
  console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${OPERATORS[0].email} / ${OPERATORS[0].password}`);
  if (!ok) loginFailed = true;

  if (loginFailed) process.exitCode = 1;
}

run()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromMongoDB());
