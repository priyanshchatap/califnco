import { initFirebaseAdmin } from './firebase-admin-init.mjs';

const INITIAL_PRODUCTS = [
  {
    productId: 'cal-ro-elite-12l',
    sku: 'CAL-RO-1201',
    name: 'Califnco AquaPure Elite RO+UV+UF',
    category: 'ro_purifier',
    description:
      'Flagship 8-stage residential RO+UV+UF water purifier with smart TDS controller, mineralizer cartridge, and food-grade 12L stainless steel storage tank.',
    customerPrice: 18999,
    mrpPrice: 23999,
    dealerPrice: 13200,
    minimumOrderQuantity: 5,
    stock: 48,
    imageUrl:
      'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=900&q=80',
    specifications: {
      purificationStages: 8,
      capacityLitersPerHour: 15,
      storageCapacityLiters: 12,
      warrantyMonths: 24,
      tdsRange: 'Up to 2000 ppm',
      highlights: ['8-Stage RO+UV+UF', '12L SS304 Tank', 'Smart TDS Meter'],
    },
    active: true,
    featured: true,
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 342,
  },
  {
    productId: 'cal-alk-pro-10l',
    sku: 'CAL-ALK-1002',
    name: 'Califnco IonBalance Alkaline + Copper RO',
    category: 'alkaline_purifier',
    description:
      'Active copper + alkaline pH booster purifier designed to restore natural pH (8.0–8.5) and essential minerals for everyday family hydration.',
    customerPrice: 21499,
    mrpPrice: 25999,
    dealerPrice: 14900,
    minimumOrderQuantity: 5,
    stock: 32,
    imageUrl:
      'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=80',
    specifications: {
      purificationStages: 9,
      capacityLitersPerHour: 15,
      storageCapacityLiters: 10,
      warrantyMonths: 24,
      tdsRange: 'Up to 2000 ppm',
      highlights: ['9-Stage Alkaline+Cu', 'pH 8.2 Balanced Water', '10L Tank'],
    },
    active: true,
    featured: true,
    isBestSeller: true,
    rating: 4.8,
    reviewCount: 218,
  },
  {
    productId: 'cal-uv-compact-7l',
    sku: 'CAL-UV-0703',
    name: 'Califnco ClearStream UV+UF Compact',
    category: 'uv_purifier',
    description:
      'Zero-water-wastage UV+UF purifier built for municipal water supplies with low TDS (< 200 ppm). Sleek wall-mount chassis with filter-life LED indicator.',
    customerPrice: 9499,
    mrpPrice: 11999,
    dealerPrice: 6600,
    minimumOrderQuantity: 8,
    stock: 65,
    imageUrl:
      'https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=900&q=80',
    specifications: {
      purificationStages: 5,
      capacityLitersPerHour: 20,
      storageCapacityLiters: 7,
      warrantyMonths: 12,
      tdsRange: 'Up to 250 ppm',
      highlights: ['5-Stage UV+UF', 'Zero Water Wastage', '7L Compact Tank'],
    },
    active: true,
    featured: false,
    isBestSeller: true,
    rating: 4.7,
    reviewCount: 189,
  },
  {
    productId: 'cal-comm-250lph',
    sku: 'CAL-COM-2504',
    name: 'Califnco Titan Commercial RO 250 LPH',
    category: 'commercial_plant',
    description:
      'Heavy-duty SS304 skid-mounted commercial RO system engineered for offices, schools, clinics, and restaurants with dual high-recovery membranes.',
    customerPrice: 64999,
    mrpPrice: 74999,
    dealerPrice: 48500,
    minimumOrderQuantity: 2,
    stock: 14,
    imageUrl:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
    specifications: {
      purificationStages: 6,
      capacityLitersPerHour: 250,
      storageCapacityLiters: 0,
      warrantyMonths: 12,
      tdsRange: 'Up to 3000 ppm',
      highlights: ['250 LPH Output', 'SS304 Industrial Skid', 'Auto Flush Valve'],
    },
    active: true,
    featured: true,
    isBestSeller: false,
    rating: 4.9,
    reviewCount: 41,
  },
  {
    productId: 'cal-kit-annual-05',
    sku: 'CAL-FLT-0505',
    name: 'Califnco Annual Sediment + Carbon + Membrane Kit',
    category: 'spare_filter',
    description:
      'Genuine OEM replacement filter pack including 5-micron spun sediment, pre-carbon block, post-carbon mineralizer, and 80 GPD TFC RO membrane.',
    customerPrice: 2899,
    mrpPrice: 3699,
    dealerPrice: 1750,
    minimumOrderQuantity: 15,
    stock: 140,
    imageUrl:
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=900&q=80',
    specifications: {
      purificationStages: 4,
      capacityLitersPerHour: 15,
      storageCapacityLiters: 0,
      warrantyMonths: 6,
      tdsRange: 'All RO Models',
      highlights: ['OEM 4-Filter Pack', '80 GPD RO Membrane', 'Universal Fit'],
    },
    active: true,
    featured: false,
    isBestSeller: true,
    rating: 4.7,
    reviewCount: 412,
  },
];

async function main() {
  const { db } = initFirebaseAdmin();
  const now = new Date().toISOString();

  for (const item of INITIAL_PRODUCTS) {
    const { dealerPrice, minimumOrderQuantity, ...productDoc } = item;
    const productRef = db.collection('products').doc(item.productId);
    const pricingRef = db.collection('dealerPricing').doc(item.productId);
    const existing = await productRef.get();

    const batch = db.batch();
    batch.set(
      productRef,
      {
        ...productDoc,
        createdAt: existing.exists ? existing.data()?.createdAt ?? now : now,
        updatedAt: now,
      },
      { merge: true }
    );
    batch.set(
      pricingRef,
      {
        productId: item.productId,
        dealerPrice,
        minimumOrderQuantity,
        updatedAt: now,
      },
      { merge: true }
    );
    await batch.commit();
    console.log(`Seeded product + dealerPricing: ${item.sku} (${item.name})`);
  }

  console.log(`Completed seeding ${INITIAL_PRODUCTS.length} products and dealerPricing records.`);
}

main().catch((err) => {
  console.error('Product seed failed:', err);
  process.exit(1);
});
