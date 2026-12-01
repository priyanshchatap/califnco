import React from 'react';
import { OrderListView } from '@/components/OrderListView';

export default function DealerOrdersRoute() {
  return <OrderListView buyerRole="dealer" />;
}
