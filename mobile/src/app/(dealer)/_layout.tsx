import { Redirect, Tabs, usePathname } from 'expo-router';
import React from 'react';
import { LoadingView } from '@/components/StateViews';
import { tabIcon } from '@/components/TabIcon';
import { BrandColors } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';

export default function DealerTabsLayout() {
  const { profile, loading } = useAuth();
  const { dealerCount } = useCart();
  const pathname = usePathname();

  if (loading) {
    return <LoadingView message="Loading dealer portal..." />;
  }

  if (!profile) {
    return <Redirect href="/(auth)/dealer-login" />;
  }

  if (profile.role !== 'dealer') {
    return <Redirect href="/(customer)" />;
  }

  const isPendingRoute = pathname === '/pending' || pathname.endsWith('/pending');
  if (profile.dealerStatus !== 'approved' && !isPendingRoute) {
    return <Redirect href="/(dealer)/pending" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: BrandColors.teal,
        tabBarInactiveTintColor: BrandColors.inkSubtle,
        tabBarStyle: isPendingRoute
          ? { display: 'none' }
          : {
              borderTopColor: BrandColors.border,
              backgroundColor: BrandColors.surface,
            },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Wholesale',
          tabBarIcon: tabIcon('business-outline'),
        }}
      />
      <Tabs.Screen
        name="bulk-cart"
        options={{
          title: 'Bulk Cart',
          tabBarBadge: dealerCount > 0 ? dealerCount : undefined,
          tabBarIcon: tabIcon('cart-outline'),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Bulk Orders',
          tabBarIcon: tabIcon('layers-outline'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Business',
          tabBarIcon: tabIcon('briefcase-outline'),
        }}
      />
      <Tabs.Screen name="pending" options={{ href: null }} />
    </Tabs>
  );
}
