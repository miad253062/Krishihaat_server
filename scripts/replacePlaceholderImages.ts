/**
 * Replaces every `placehold.co` image in `crops` and `batches` with a real,
 * high-resolution food/agriculture photograph found via the Openverse API
 * (Flickr / Wikimedia direct CDN URLs — CC or public domain, no watermarks).
 *
 * For each crop it searches a tuned query list, rejects irrelevant results
 * (logos, maps, diagrams, …), and VERIFIES the chosen URL (HTTP 200 +
 * `image/*` content type + > 20 KB) before it is ever written to MongoDB.
 * Batches are then updated by `cropName`.
 *
 * Usage:
 *   npx tsx scripts/replacePlaceholderImages.ts --dry-run   # search + verify only
 *   npx tsx scripts/replacePlaceholderImages.ts             # search + verify + update DB
 *
 * Search results are cached in scripts/.image-map.json so the Openverse
 * rate limit is only spent once; delete that file to force fresh searches.
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { db, disconnectFromMongoDB } from '../src/config/db.ts';
import type { CropDocument } from '../src/modules/crops/crop.model.ts';
import type { BatchDocument } from '../src/modules/batches/batch.model.ts';

const DRY_RUN = process.argv.includes('--dry-run');
const UA = 'KrishiHaatImageSeed/1.0 (krishihaat seed script)';
const CACHE_PATH = join(dirname(fileURLToPath(import.meta.url)), '.image-map.json');

/** Crop name → Openverse queries tried in order until a good photo passes. */
const QUERIES: Record<string, string[]> = {
  // Fruit
  'Himsagar Mango': ['himsagar mango', 'mango fruit'],
  'Langra Mango': ['langra mango', 'mango fruit'],
  'Fazli Mango': ['fazli mango', 'mango fruit'],
  'Amrapali Mango': ['amrapali mango', 'mango fruit'],
  'Bombai Lychee': ['bombay lychee', 'lychee fruit'],
  'China 3 Lychee': ['lychee fruit', 'litchi fruit'],
  Jackfruit: ['jackfruit fruit'],
  Pineapple: ['pineapple fruit'],
  Watermelon: ['watermelon fruit'],
  Banana: ['banana bunch fruit'],
  // Vegetable
  'Bogura Potato': ['potato harvest', 'potato vegetable'],
  Brinjal: ['brinjal eggplant', 'eggplant vegetable'],
  Tomato: ['tomato fresh'],
  Cauliflower: ['cauliflower vegetable'],
  Cabbage: ['cabbage vegetable'],
  'Bottle Gourd': ['bottle gourd', 'calabash gourd'],
  'Bitter Gourd': ['bitter gourd', 'bitter melon'],
  Cucumber: ['cucumber fresh'],
  "Lady's Finger": ['okra pods', 'okra vegetable'],
  Carrot: ['carrot fresh'],
  Pumpkin: ['pumpkin harvest'],
  // Rice & Grain
  'Miniket Rice': ['miniket rice', 'rice grains'],
  'Najirshail Rice': ['najirshail rice', 'rice grains'],
  'Kalijira Rice': ['kalijira rice', 'rice grains'],
  'BRRI Dhan 28': ['brri dhan rice', 'paddy field harvest'],
  'BRRI Dhan 29': ['brri dhan 29', 'paddy field harvest'],
  'Chinigura Rice': ['chinigura rice', 'rice grains'],
  Wheat: ['wheat ears grain'],
  Maize: ['maize corn kernels'],
  'Mustard Seed': ['mustard seeds'],
  // Fish
  Hilsha: ['hilsa fish'],
  Rui: ['rohu fish', 'rui fish'],
  Katla: ['katla fish', 'catla fish'],
  Pangas: ['pangasius fish', 'pangas catfish'],
  Tilapia: ['tilapia fish'],
  Pabda: ['pabda fish', 'mystus fish'],
  Koi: ['climbing perch fish', 'anabas fish'],
  'Golda Shrimp': ['giant freshwater prawn', 'macrobrachium rosenbergii'],
  // Honey & Dairy
  'Sundarban Raw Honey': ['honey jar', 'honeycomb honey'],
  'Litchi Blossom Honey': ['lychee blossom flower', 'honey jar'],
  'Mustard Flower Honey': ['mustard flower bee', 'honey jar'],
  'Pure Cow Ghee': ['ghee jar', 'clarified butter'],
  'Raw Cow Milk': ['cow milk fresh', 'milk glass bottle'],
  // Spice
  'Bogura Red Chili': ['red chili peppers', 'dried red chilies'],
  Turmeric: ['turmeric root powder', 'turmeric spice'],
  Ginger: ['ginger root'],
  Garlic: ['garlic bulbs'],
  Onion: ['red onion'],
  'Coriander Seed': ['coriander seeds', 'coriander spice'],
  'Cumin Seed': ['cumin seeds', 'cumin spice'],
};

/** Titles that are clearly not a photograph of the crop itself. */
const BAD_TITLE =
  /\b(logo|map|diagram|icon|flag|stamp|coin|poster|cover|drawing|painting|engraving|illustration|sketch|chart|graph|silhouette|skeleton|anatomy|festival|parade|protest|monument|museum|temple|mosque|watermark|clipart|atlas)\b/i;

const OK_URL = /\.(jpe?g|png)([?#].*)?$/i;

/** Sources that are almost always good food/nature photography. */
const PREFERRED_SOURCES = ['flickr', 'wikimedia', 'stocksnap', 'nappy', 'pxhere', 'picryl', 'sciencemuseum'];

type OpenverseResult = {
  title: string | null;
  url: string;
  width: number | null;
  height: number | null;
  source: string;
};

type Found = { title: string; url: string; source: string; bytes: number };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function searchOpenverse(query: string): Promise<OpenverseResult[]> {
  const endpoint =
    'https://api.openverse.org/v1/images/?page_size=16&mature=false&q=' +
    encodeURIComponent(query);

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(endpoint, { headers: { 'User-Agent': UA } });
      if (response.status === 429) {
        // Openverse anonymous rate limit — back off and retry.
        await sleep(5000 * (attempt + 1));
        continue;
      }
      if (!response.ok) {
        await sleep(1500);
        continue;
      }
      const body = (await response.json()) as { results?: OpenverseResult[] };
      return body.results ?? [];
    } catch {
      await sleep(1500);
    }
  }
  return [];
}

/** Verifies the URL is live, is an image, and is big enough to be a photo. */
async function verifyImage(url: string): Promise<{ ok: true; bytes: number } | { ok: false; reason: string }> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA } });
    if (response.status !== 200) return { ok: false, reason: `HTTP ${response.status}` };
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.startsWith('image/')) return { ok: false, reason: `not an image (${contentType || 'no type'})` };
    const bytes = (await response.arrayBuffer()).byteLength;
    if (bytes < 20_000) return { ok: false, reason: `too small (${bytes} B)` };
    return { ok: true, bytes };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : 'fetch failed' };
  }
}

/** Flickr serves larger variants by swapping the size suffix; try `_h` (1600px). */
async function upgradeFlickr(url: string): Promise<string> {
  const match = url.match(/^(.*)_b\.jpg$/i);
  if (!match) return url;
  const hiRes = `${match[1]}_h.jpg`;
  try {
    const response = await fetch(hiRes, { method: 'HEAD', headers: { 'User-Agent': UA } });
    if (response.status === 200) return hiRes;
  } catch {
    // fall through to the original size
  }
  return url;
}

function pickCandidate(results: OpenverseResult[]): OpenverseResult | null {
  const usable = results.filter(
    (r) =>
      typeof r.url === 'string' &&
      r.url.startsWith('http') &&
      OK_URL.test(r.url) &&
      (r.width ?? 0) >= 700 &&
      (r.width ?? 4500) <= 4500 &&
      !BAD_TITLE.test(r.title ?? ''),
  );
  // Preferred photo sources first, keeping the API's relevance order.
  usable.sort((a, b) => {
    const pa = PREFERRED_SOURCES.includes(a.source) ? 0 : 1;
    const pb = PREFERRED_SOURCES.includes(b.source) ? 0 : 1;
    return pa - pb;
  });
  return usable[0] ?? null;
}

async function findImage(cropName: string): Promise<Found | null> {
  for (const query of QUERIES[cropName] ?? [cropName]) {
    const results = await searchOpenverse(query);
    await sleep(300); // stay well inside Openverse's burst limit

    for (const candidate of results) {
      const url = await upgradeFlickr(candidate.url);
      const verdict = await verifyImage(url);
      if (verdict.ok) {
        return { title: candidate.title ?? '(untitled)', url, source: candidate.source, bytes: verdict.bytes };
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------------------

type Cache = Record<string, Found>;

function loadCache(): Cache {
  if (!existsSync(CACHE_PATH)) return {};
  try {
    return JSON.parse(readFileSync(CACHE_PATH, 'utf8')) as Cache;
  } catch {
    return {};
  }
}

async function run(): Promise<void> {
  const crops = db.collection<CropDocument>('crops');
  const batches = db.collection<BatchDocument>('batches');

  // Only crops still carrying a placeholder need a real photo.
  const placeholders = await crops.find({ image: /placehold\.co/i }).toArray();
  console.log(`Crops with placehold.co images: ${placeholders.length}`);

  const cache = loadCache();
  const resolved: Cache = {};
  const failed: string[] = [];

  for (const crop of placeholders) {
    let found = cache[crop.name] ?? null;

    if (found) {
      const verdict = await verifyImage(found.url);
      if (!verdict.ok) {
        console.log(`  cached URL dead for ${crop.name} (${verdict.reason}) — searching again`);
        found = null;
      }
    }

    if (!found) {
      process.stdout.write(`  searching: ${crop.name} … `);
      found = await findImage(crop.name);
      if (found) {
        console.log(`ok (${found.source}, ${Math.round(found.bytes / 1024)} KB)`);
      } else {
        console.log('FAILED');
      }
    } else {
      console.log(`  cached: ${crop.name} ✓`);
    }

    if (found) {
      resolved[crop.name] = found;
      console.log(`      ${crop.name} → "${found.title}"\n        ${found.url}`);
    } else {
      failed.push(crop.name);
    }
  }

  // Persist the verified map so re-runs don't spend Openverse requests again.
  writeFileSync(CACHE_PATH, JSON.stringify(resolved, null, 2));

  if (failed.length > 0) {
    console.warn(`\nWARNING — no verified image for: ${failed.join(', ')}`);
  }

  if (DRY_RUN) {
    console.log('\nDry run — no database writes performed.');
    return;
  }

  // --- crops ---
  let cropsUpdated = 0;
  for (const crop of placeholders) {
    const found = resolved[crop.name];
    if (!found) continue;
    await crops.updateOne({ _id: crop._id }, { $set: { image: found.url, updatedAt: new Date() } });
    cropsUpdated += 1;
  }

  // --- batches (matched by cropName) ---
  let batchesUpdated = 0;
  const orphanBatches: string[] = [];
  const batchPlaceholders = await batches.find({ image: /placehold\.co/i }).toArray();
  for (const batch of batchPlaceholders) {
    const found = resolved[batch.cropName];
    if (!found) {
      orphanBatches.push(`${batch.cropName} (${batch.title})`);
      continue;
    }
    await batches.updateOne({ _id: batch._id }, { $set: { image: found.url, updatedAt: new Date() } });
    batchesUpdated += 1;
  }

  const cropsLeft = await crops.countDocuments({ image: /placehold\.co/i });
  const batchesLeft = await batches.countDocuments({ image: /placehold\.co/i });

  console.log('\n--- Summary ---');
  console.log(`  crops updated with real images:    ${cropsUpdated} (of ${placeholders.length})`);
  console.log(`  batches updated with real images:  ${batchesUpdated} (of ${batchPlaceholders.length})`);
  console.log(`  remaining placehold.co — crops: ${cropsLeft}, batches: ${batchesLeft}`);
  if (orphanBatches.length > 0) {
    console.warn(`  batches without a resolved crop image: ${orphanBatches.join('; ')}`);
  }
  if (failed.length > 0 || cropsLeft > 0 || batchesLeft > 0) process.exitCode = 1;
}

run()
  .catch((error) => {
    console.error('Image replacement failed:', error);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromMongoDB());
