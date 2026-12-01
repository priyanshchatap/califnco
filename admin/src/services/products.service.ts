import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { getFirebaseClient } from '@/lib/firebase/client';
import {
  AdminCatalogInput,
  AdminCatalogItem,
  DealerPricing,
  Product,
} from '@/types/domain';

const PRODUCTS_COL = 'products';
const PRICING_COL = 'dealerPricing';

function mergeCatalog(
  products: Product[],
  pricingMap: Map<string, DealerPricing>
): AdminCatalogItem[] {
  return products.map((product) => ({
    product,
    dealerPricing: pricingMap.get(product.productId) ?? {
      productId: product.productId,
      dealerPrice: Math.round(product.customerPrice * 0.72),
      minimumOrderQuantity: 5,
    },
  }));
}

export function subscribeCatalogItems(
  onData: (items: AdminCatalogItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const { db } = getFirebaseClient();
  let latestProducts: Product[] = [];
  let latestPricing = new Map<string, DealerPricing>();
  let productsReady = false;
  let pricingReady = false;

  const emit = () => {
    if (!productsReady || !pricingReady) return;
    onData(mergeCatalog(latestProducts, latestPricing));
  };

  const unsubProducts = onSnapshot(
    query(collection(db, PRODUCTS_COL), orderBy('createdAt', 'desc')),
    (snapshot) => {
      latestProducts = snapshot.docs.map((d) => ({
        ...(d.data() as Product),
        productId: d.id,
      }));
      productsReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  const unsubPricing = onSnapshot(
    collection(db, PRICING_COL),
    (snapshot) => {
      const next = new Map<string, DealerPricing>();
      snapshot.docs.forEach((d) => {
        const data = d.data() as DealerPricing;
        next.set(d.id, { ...data, productId: d.id });
      });
      latestPricing = next;
      pricingReady = true;
      emit();
    },
    (error) => {
      if (onError) onError(error);
    }
  );

  return () => {
    unsubProducts();
    unsubPricing();
  };
}

export async function listCatalogItems(): Promise<AdminCatalogItem[]> {
  const { db } = getFirebaseClient();
  const [productsSnap, pricingSnap] = await Promise.all([
    getDocs(query(collection(db, PRODUCTS_COL), orderBy('createdAt', 'desc'))),
    getDocs(collection(db, PRICING_COL)),
  ]);

  const pricingMap = new Map<string, DealerPricing>();
  pricingSnap.docs.forEach((d) => {
    const data = d.data() as DealerPricing;
    pricingMap.set(d.id, { ...data, productId: d.id });
  });

  return productsSnap.docs.map((d) => {
    const raw = d.data() as Product;
    const product: Product = { ...raw, productId: d.id };
    const pricing = pricingMap.get(d.id) ?? {
      productId: d.id,
      dealerPrice: Math.round(product.customerPrice * 0.72),
      minimumOrderQuantity: 5,
    };
    return { product, dealerPricing: pricing };
  });
}

export async function createCatalogItem(
  input: AdminCatalogInput
): Promise<AdminCatalogItem> {
  const { db } = getFirebaseClient();
  const now = new Date().toISOString();
  const productRef = doc(collection(db, PRODUCTS_COL));
  const pricingRef = doc(db, PRICING_COL, productRef.id);

  const product: Product = {
    productId: productRef.id,
    name: input.name,
    sku: input.sku,
    category: input.category,
    description: input.description,
    customerPrice: input.customerPrice,
    mrpPrice: input.mrpPrice,
    stock: input.stock,
    imageUrl: input.imageUrl,
    specifications: input.specifications,
    active: input.active,
    featured: input.featured ?? false,
    createdAt: now,
    updatedAt: now,
  };

  const dealerPricing: DealerPricing = {
    productId: productRef.id,
    dealerPrice: input.dealerPrice,
    minimumOrderQuantity: input.minimumOrderQuantity,
    updatedAt: now,
  };

  const batch = writeBatch(db);
  batch.set(productRef, product);
  batch.set(pricingRef, dealerPricing);
  await batch.commit();

  return { product, dealerPricing };
}

export async function updateCatalogItem(
  productId: string,
  input: Partial<AdminCatalogInput>
): Promise<void> {
  const { db } = getFirebaseClient();
  const now = new Date().toISOString();
  const batch = writeBatch(db);

  const productUpdates: Record<string, unknown> = { updatedAt: now };
  if (input.name !== undefined) productUpdates.name = input.name;
  if (input.sku !== undefined) productUpdates.sku = input.sku;
  if (input.category !== undefined) productUpdates.category = input.category;
  if (input.description !== undefined) productUpdates.description = input.description;
  if (input.customerPrice !== undefined)
    productUpdates.customerPrice = input.customerPrice;
  if (input.mrpPrice !== undefined) productUpdates.mrpPrice = input.mrpPrice;
  if (input.stock !== undefined) productUpdates.stock = input.stock;
  if (input.imageUrl !== undefined) productUpdates.imageUrl = input.imageUrl;
  if (input.specifications !== undefined)
    productUpdates.specifications = input.specifications;
  if (input.active !== undefined) productUpdates.active = input.active;
  if (input.featured !== undefined) productUpdates.featured = input.featured;

  batch.update(doc(db, PRODUCTS_COL, productId), productUpdates);

  if (
    input.dealerPrice !== undefined ||
    input.minimumOrderQuantity !== undefined
  ) {
    batch.set(
      doc(db, PRICING_COL, productId),
      {
        productId,
        ...(input.dealerPrice !== undefined ? { dealerPrice: input.dealerPrice } : {}),
        ...(input.minimumOrderQuantity !== undefined
          ? { minimumOrderQuantity: input.minimumOrderQuantity }
          : {}),
        updatedAt: now,
      },
      { merge: true }
    );
  }

  await batch.commit();
}

export async function deleteCatalogItem(productId: string): Promise<void> {
  const { db } = getFirebaseClient();
  const batch = writeBatch(db);
  batch.delete(doc(db, PRODUCTS_COL, productId));
  batch.delete(doc(db, PRICING_COL, productId));
  await batch.commit();
}
