import React from 'react';
import { OrderListView } from '@/components/OrderListView';

export default function CustomerOrdersRoute() {
  return <OrderListView buyerRole="customer" />;
}
