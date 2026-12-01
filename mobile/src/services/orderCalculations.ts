import type { BuyerRole, CartItem, CatalogProduct } from '../types/domain';

export const GST_RATE = 0.18;
export const FREE_SHIPPING_THRESHOLD = 10000;
export const STANDARD_SHIPPING_CHARGE = 250;

export function getEffectiveUnitPrice(
  product: CatalogProduct,
  buyerRole: BuyerRole
): number {
  if (buyerRole === 'dealer') {
    if (!product.dealerPricing) {
      throw new Error(
        `Wholesale pricing unavailable for "${product.name}". Only approved dealers with valid dealerPricing records can order.`
      );
    }
    return product.dealerPricing.dealerPrice;
  }
  return product.customerPrice;
}

export function validateBulkCartItems(items: CartItem[]): string[] {
  const errors: string[] = [];
  for (const item of items) {
    if (!item.product.dealerPricing) {
      errors.push(`${item.product.name}: missing wholesale pricing in dealerPricing.`);
      continue;
    }
    const moq = Math.max(1, item.product.dealerPricing.minimumOrderQuantity);
    if (item.quantity < moq) {
      errors.push(
        `${item.product.name}: minimum order quantity is ${moq} units (current: ${item.quantity}).`
      );
    }
    if (item.quantity > item.product.stock) {
      errors.push(
        `${item.product.name}: requested ${item.quantity} exceeds stock (${item.product.stock}).`
      );
    }
  }
  return errors;
}

export function calculateOrderTotals(
  items: CartItem[],
  buyerRole: BuyerRole
): {
  itemCount: number;
  subtotal: number;
  taxAmount: number;
  shippingCharge: number;
  totalAmount: number;
} {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const unitPrice =
      buyerRole === 'dealer'
        ? item.product.dealerPricing?.dealerPrice ?? 0
        : item.product.customerPrice;
    return sum + unitPrice * item.quantity;
  }, 0);

  const taxAmount = Math.round(subtotal * GST_RATE);
  const shippingCharge =
    subtotal === 0 || buyerRole === 'dealer' || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_CHARGE;
  const totalAmount = subtotal + taxAmount + shippingCharge;

  return {
    itemCount,
    subtotal,
    taxAmount,
    shippingCharge,
    totalAmount,
  };
}
