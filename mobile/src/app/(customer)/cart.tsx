import React from 'react';
import { CartView } from '@/components/CartView';

export default function CustomerCartRoute() {
  return <CartView buyerRole="customer" />;
}
