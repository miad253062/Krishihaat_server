/**
 * Idempotent seed for 50 Bangladeshi crop master records in `crops`.
 *
 *   npx tsx scripts/seedCrops.ts
 *
 * Skips any crop whose name already exists (case-insensitive), so re-running
 * never creates duplicates. All seeded crops are `isActive: true`.
 */
import { db, disconnectFromMongoDB } from '../src/config/db.ts';
import type { CropDocument } from '../src/modules/crops/crop.model.ts';

/** Shape of one seed row — `image` is generated from the name. */
type SeedCrop = {
  name: string;
  category: CropDocument['category'];
  defaultUnit: CropDocument['defaultUnit'];
  description: string;
};

/** Clean placeholder image matching the green theme (always loads). */
const imageFor = (name: string): string =>
  `https://placehold.co/600x400/f0fdf4/166534?text=${encodeURIComponent(name)}`;

const SEED_CROPS: SeedCrop[] = [
  // ---- Fruit (10) --------------------------------------------------------
  { name: 'Himsagar Mango', category: 'Fruit', defaultUnit: 'kg', description: 'Fibre-free Rajshahi mango with intense aroma and honey-like sweetness.' },
  { name: 'Langra Mango', category: 'Fruit', defaultUnit: 'kg', description: 'Green-skinned mango with tangy, fibreless flesh that stays green when ripe.' },
  { name: 'Fazli Mango', category: 'Fruit', defaultUnit: 'kg', description: 'Oversized juicy mango from Chapainawabganj, loved for its thick pulp.' },
  { name: 'Amrapali Mango', category: 'Fruit', defaultUnit: 'kg', description: 'Dwarf-variety mango with deep orange, nearly fibreless sweet flesh.' },
  { name: 'Bombai Lychee', category: 'Fruit', defaultUnit: 'kg', description: 'Round lychee from Rajshahi with thin skin and juicy translucent pulp.' },
  { name: 'China 3 Lychee', category: 'Fruit', defaultUnit: 'kg', description: 'Early-season lychee with a bright red shell and rich floral sweetness.' },
  { name: 'Jackfruit', category: 'Fruit', defaultUnit: 'piece', description: "The world's largest tree fruit with sweet golden bulbs when ripe." },
  { name: 'Pineapple', category: 'Fruit', defaultUnit: 'piece', description: 'Fragrant Satkhira pineapple with crisp golden flesh and low acidity.' },
  { name: 'Watermelon', category: 'Fruit', defaultUnit: 'piece', description: "Crisp hydrating melon grown in Jashore's sandy riverbed soil." },
  { name: 'Banana', category: 'Fruit', defaultUnit: 'dozen', description: 'Sweet Cavendish bananas ripened naturally without artificial chemicals.' },

  // ---- Vegetable (11) ---------------------------------------------------
  { name: 'Bogura Potato', category: 'Vegetable', defaultUnit: 'kg', description: 'Starchy high-yield potato from Bogura, ideal for everyday cooking.' },
  { name: 'Brinjal', category: 'Vegetable', defaultUnit: 'kg', description: 'Glossy purple eggplant, a staple of Bengali curries and bharta.' },
  { name: 'Tomato', category: 'Vegetable', defaultUnit: 'kg', description: 'Firm red tomato grown year-round in Rajshahi and Bogura greenhouses.' },
  { name: 'Cauliflower', category: 'Vegetable', defaultUnit: 'kg', description: 'Tight white winter florets from Rajshahi cool-season fields.' },
  { name: 'Cabbage', category: 'Vegetable', defaultUnit: 'kg', description: 'Crisp layered cabbage, sweet and mild after the first frost.' },
  { name: 'Bottle Gourd', category: 'Vegetable', defaultUnit: 'kg', description: 'Long pale-green gourd with soft flesh for curries and dal.' },
  { name: 'Bitter Gourd', category: 'Vegetable', defaultUnit: 'kg', description: 'Ridged bitter melon prized for its distinctive sharp flavour.' },
  { name: 'Cucumber', category: 'Vegetable', defaultUnit: 'kg', description: 'Cool crunchy cucumber grown in protective net houses.' },
  { name: "Lady's Finger", category: 'Vegetable', defaultUnit: 'kg', description: 'Tender okra pods, essential for Bengali begun and jhol.' },
  { name: 'Carrot', category: 'Vegetable', defaultUnit: 'kg', description: 'Sweet orange carrot from Bogura winter vegetable belt.' },
  { name: 'Pumpkin', category: 'Vegetable', defaultUnit: 'kg', description: 'Golden-fleshed pumpkin that sweetens naturally as it cures.' },

  // ---- Rice & Grain (9) -------------------------------------------------
  { name: 'Miniket Rice', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Slender aromatic everyday rice, the most popular table rice in Bangladesh.' },
  { name: 'Najirshail Rice', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Fragrant short-grain rice that stays soft long after cooking.' },
  { name: 'Kalijira Rice', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Tiny aromatic rice, also called Birinji, used for pulao and payesh.' },
  { name: 'BRRI Dhan 28', category: 'Rice & Grain', defaultUnit: 'kg', description: 'High-yielding wet-season paddy from the Bangladesh Rice Research Institute.' },
  { name: 'BRRI Dhan 29', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Short-duration aromatic paddy that tolerates flood-prone fields.' },
  { name: 'Chinigura Rice', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Small fragrant rice, traditional for khichuri and biryani.' },
  { name: 'Wheat', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Golden winter wheat from Dinajpur, milled fresh for atta.' },
  { name: 'Maize', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Yellow maize kernel used for feed, flour and industrial starch.' },
  { name: 'Mustard Seed', category: 'Rice & Grain', defaultUnit: 'kg', description: 'Tiny pungent seeds cold-pressed into fresh mustard oil.' },

  // ---- Fish (8) ---------------------------------------------------------
  { name: 'Hilsha', category: 'Fish', defaultUnit: 'kg', description: "Bangladesh's national fish, prized for its rich oily flesh and roe." },
  { name: 'Rui', category: 'Fish', defaultUnit: 'kg', description: 'Freshwater carp, the everyday fish of Bengali fish curry.' },
  { name: 'Katla', category: 'Fish', defaultUnit: 'kg', description: 'Large river carp with a broad head, favoured for celebratory meals.' },
  { name: 'Pangas', category: 'Fish', defaultUnit: 'kg', description: 'Fast-growing catfish farmed in the Padma basin, mild and boneless.' },
  { name: 'Tilapia', category: 'Fish', defaultUnit: 'kg', description: 'Hardy farmed tilapia, an affordable everyday source of protein.' },
  { name: 'Pabda', category: 'Fish', defaultUnit: 'kg', description: 'Delicate slippery catfish loved in mustard-based Bengali curries.' },
  { name: 'Koi', category: 'Fish', defaultUnit: 'kg', description: 'Climbing perch that survives in ponds with little dissolved oxygen.' },
  { name: 'Golda Shrimp', category: 'Fish', defaultUnit: 'kg', description: 'Large freshwater prawn with sweet firm flesh, a delicacy of the coast.' },

  // ---- Honey & Dairy (5) ------------------------------------------------
  { name: 'Sundarban Raw Honey', category: 'Honey & Dairy', defaultUnit: 'piece', description: 'Unheated wild honey gathered from Sundarban mangrove blossoms.' },
  { name: 'Litchi Blossom Honey', category: 'Honey & Dairy', defaultUnit: 'piece', description: 'Light honey carrying the delicate fragrance of Rajshahi lychee flowers.' },
  { name: 'Mustard Flower Honey', category: 'Honey & Dairy', defaultUnit: 'piece', description: 'Golden pungent honey from the winter mustard fields of Dinajpur.' },
  { name: 'Pure Cow Ghee', category: 'Honey & Dairy', defaultUnit: 'piece', description: 'Slow-churned ghee from grass-fed cows with a rich nutty aroma.' },
  { name: 'Raw Cow Milk', category: 'Honey & Dairy', defaultUnit: 'litre', description: 'Fresh unpasteurised milk collected from local dairy farms each morning.' },

  // ---- Spice (7) --------------------------------------------------------
  { name: 'Bogura Red Chili', category: 'Spice', defaultUnit: 'kg', description: 'Sun-dried crimson chillies from Bogura with deep colour and sharp heat.' },
  { name: 'Turmeric', category: 'Spice', defaultUnit: 'kg', description: 'Bright orange finger turmeric, ground fresh for curries and pastes.' },
  { name: 'Ginger', category: 'Spice', defaultUnit: 'kg', description: 'Plump aromatic rhizome with a warm citrusy bite.' },
  { name: 'Garlic', category: 'Spice', defaultUnit: 'kg', description: 'Firm white garlic bulbs with tight cloves and pungent flavour.' },
  { name: 'Onion', category: 'Spice', defaultUnit: 'kg', description: 'Crisp red onion, the aromatic base of every Bengali dish.' },
  { name: 'Coriander Seed', category: 'Spice', defaultUnit: 'kg', description: 'Round earthy seeds dry-roasted for garam masala blends.' },
  { name: 'Cumin Seed', category: 'Spice', defaultUnit: 'kg', description: 'Slender dark cumin with a warm smoky aroma for tempering oil.' },
];

async function run(): Promise<void> {
  const crops = db.collection<CropDocument>('crops');

  // Existing names (trimmed, lowercased) make the seed idempotent.
  const existing = new Set(
    (
      await crops.find({}, { projection: { name: 1 } }).toArray()
    ).map((doc) => doc.name.trim().toLowerCase())
  );

  let inserted = 0;
  let skipped = 0;

  for (const crop of SEED_CROPS) {
    if (existing.has(crop.name.trim().toLowerCase())) {
      skipped += 1;
      continue;
    }

    const now = new Date();
    await crops.insertOne({
      ...crop,
      image: imageFor(crop.name),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    inserted += 1;
  }

  const total = await crops.countDocuments();
  const rows = await crops.find({}, { projection: { category: 1, isActive: 1 } }).toArray();
  const byCategory: Record<string, number> = {};
  let activeCount = 0;
  for (const row of rows) {
    byCategory[row.category] = (byCategory[row.category] ?? 0) + 1;
    if (row.isActive) activeCount += 1;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} skipped (already existed).`);
  console.log(`crops total: ${total} (${activeCount} active)`);
  for (const [category, count] of Object.entries(byCategory).sort()) {
    console.log(`  ${category}: ${count}`);
  }
}

run()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromMongoDB());
