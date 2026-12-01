import { Redirect, Tabs } from 'expo-router';
import React from 'react';
import { LoadingView } from '@/components/StateViews';
import { tabIcon } from '@/components/TabIcon';
import { BrandColors } from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';

export default function CustomerTabsLayout() {
  const { profile, loading } = useAuth();
  const { customerCount } = useCart();

  if (loading) {
    return <LoadingView message="Loading Califnco storefront..." />;
  }

  if (profile && profile.role === 'dealer') {
    return (
      <Redirect
        href={profile.dealerStatus === 'approved' ? '/(dealer)' : '/(dealer)/pending'}
      />
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: BrandColors.navy,
        tabBarInactiveTintColor: BrandColors.inkSubtle,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        tabBarStyle: {
          borderTopColor: BrandColors.border,
          backgroundColor: BrandColors.surface,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: tabIcon('home-outline') }}
      />
      <Tabs.Screen
        name="products"
        options={{ title: 'Shop', tabBarIcon: tabIcon('water-outline') }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarBadge: customerCount > 0 ? customerCount : undefined,
          tabBarIcon: tabIcon('cart-outline'),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: 'Orders', tabBarIcon: tabIcon('receipt-outline') }}
      />
      <Tabs.Screen
        name="services"
        options={{ title: 'Service', tabBarIcon: tabIcon('construct-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline') }}
      />
    </Tabs>
  );
}
