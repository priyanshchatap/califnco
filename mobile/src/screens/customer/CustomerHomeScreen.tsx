import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { CategoryCard } from '@/components/CategoryCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ProductCard } from '@/components/ProductCard';
import { ScreenContainer } from '@/components/ScreenContainer';
import { SearchBar } from '@/components/SearchBar';
import {
  EmptyView,
  ErrorView,
  FirebaseConfigBanner,
  LoadingView,
} from '@/components/StateViews';
import {
  BrandColors,
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  Radii,
} from '@/constants/branding';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useFirestoreSubscription } from '@/hooks/useFirestoreSubscription';
import { subscribeActiveProducts } from '@/services/firestoreService';
import { CatalogProduct, ProductCategory } from '@/types/domain';

interface PromoBanner {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  cta: string;
  category: ProductCategory;
  imageUrl: string;
}

const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'promo-ro',
    badge: 'BEST VALUE RO',
    title: 'Smart 8-Stage RO + UV Purifiers',
    subtitle: 'Mineral-balanced hydration with complimentary doorstep installation.',
    cta: 'Shop RO Systems',
    category: 'ro_purifier',
    imageUrl:
      'https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'promo-alkaline',
    badge: 'ALKALINE + COPPER',
    title: 'pH 8.2 Active Copper Series',
    subtitle: 'Restores essential minerals while eliminating 99.99% impurities.',
    cta: 'Explore Alkaline',
    category: 'alkaline_purifier',
    imageUrl:
      'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'promo-filters',
    badge: 'GENUINE OEM',
    title: 'Annual Membrane & Filter Kits',
    subtitle: 'Keep your purifier running at peak TDS efficiency year-round.',
    cta: 'View Filter Kits',
    category: 'spare_filter',
    imageUrl:
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=900&q=80',
  },
];

export function CustomerHomeScreen() {
  const router = useRouter();
  const { profile, isFirebaseConfigured } = useAuth();
  const { addToCart } = useCart();

  const subscribeProducts = useCallback(
    (onData: (items: CatalogProduct[]) => void, onError: (err: Error) => void) =>
      subscribeActiveProducts(onData, onError),
    []
  );

  const { data: products, loading, error, retry } = useFirestoreSubscription(
    subscribeProducts,
    isFirebaseConfigured
  );

  const [searchText, setSearchText] = useState('');

  const featuredProducts = useMemo(
    () => (products ?? []).filter((p) => p.featured),
    [products]
  );

  const bestSellers = useMemo(() => {
    const list = products ?? [];
    const flagged = list.filter((p) => p.isBestSeller);
    return flagged.length > 0 ? flagged : list.slice(0, 4);
  }, [products]);

  const handleQuickAdd = (product: CatalogProduct) => {
    addToCart(product, 1, 'customer');
    Alert.alert('Added to Cart', `${product.name} added to your cart.`);
  };

  const handleSearchSubmit = () => {
    const trimmed = searchText.trim();
    router.push({
      pathname: '/(customer)/products',
      params: trimmed ? { q: trimmed } : {},
    });
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={`Hello, ${profile?.name?.split(' ')[0] || 'Guest'}`}
        subtitle="Califnco Pure Water Store"
        showBrand
      />

      {!isFirebaseConfigured ? (
        <View style={styles.sectionPad}>
          <FirebaseConfigBanner />
        </View>
      ) : null}

      {isFirebaseConfigured && loading ? (
        <LoadingView message="Syncing Califnco catalog..." />
      ) : null}
      {isFirebaseConfigured && error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : null}

      {!isFirebaseConfigured ? (
        <EmptyView
          icon="cloud-offline-outline"
          title="Connect Firebase to load products"
          description="Set EXPO_PUBLIC_FIREBASE_* in mobile/.env and seed products in Cloud Firestore."
        />
      ) : null}

      {isFirebaseConfigured && !loading && !error ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.sectionPad}>
            <SearchBar
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearchSubmit}
              placeholder="Search RO, UV, Alkaline purifiers..."
            />
          </View>

          {/* Promotional Banners Carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promoList}
          >
            {PROMO_BANNERS.map((banner) => (
              <View key={banner.id} style={styles.promoCard}>
                <View style={styles.promoCopy}>
                  <View style={styles.promoPill}>
                    <Text style={styles.promoPillText}>{banner.badge}</Text>
                  </View>
                  <Text style={styles.promoTitle}>{banner.title}</Text>
                  <Text style={styles.promoSub}>{banner.subtitle}</Text>
                  <PrimaryButton
                    title={banner.cta}
                    variant="accent"
                    onPress={() =>
                      router.push({
                        pathname: '/(customer)/products',
                        params: { category: banner.category },
                      })
                    }
                    style={styles.promoBtn}
                  />
                </View>
                <Image
                  source={{ uri: banner.imageUrl }}
                  style={styles.promoImg}
                  contentFit="cover"
                />
              </View>
            ))}
          </ScrollView>

          {/* Categories */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shop by Technology</Text>
            <Pressable onPress={() => router.push('/(customer)/products')}>
              <Text style={styles.seeAll}>View All</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {(Object.entries(CATEGORY_LABELS) as [ProductCategory, string][]).map(
              ([key, label]) => (
                <CategoryCard
                  key={key}
                  label={label}
                  icon={CATEGORY_ICONS[key] as keyof typeof Ionicons.glyphMap}
                  onPress={() =>
                    router.push({
                      pathname: '/(customer)/products',
                      params: { category: key },
                    })
                  }
                />
              )
            )}
          </ScrollView>

          {/* Featured Products */}
          {featuredProducts.length > 0 ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Featured Purifiers</Text>
                <Pressable onPress={() => router.push('/(customer)/products')}>
                  <Text style={styles.seeAll}>Explore</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {featuredProducts.map((item) => (
                  <ProductCard
                    key={item.productId}
                    product={item}
                    variant="featured"
                    onPress={() => router.push(`/product/${item.productId}`)}
                    onAdd={() => handleQuickAdd(item)}
                  />
                ))}
              </ScrollView>
            </>
          ) : null}

          {/* Best Sellers */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Best Sellers</Text>
            <Pressable onPress={() => router.push('/(customer)/products')}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          {bestSellers.length === 0 ? (
            <View style={styles.sectionPad}>
              <EmptyView
                icon="water-outline"
                title="No active products yet"
                description="Run the seed script or add products from the Califnco Admin Console."
              />
            </View>
          ) : (
            <View style={styles.gridWrap}>
              {bestSellers.map((item) => (
                <View key={item.productId} style={styles.gridCol}>
                  <ProductCard
                    product={item}
                    variant="grid"
                    onPress={() => router.push(`/product/${item.productId}`)}
                    onAdd={() => handleQuickAdd(item)}
                  />
                </View>
              ))}
            </View>
          )}

          <View style={styles.sectionPad}>
            <Pressable
              onPress={() => router.push('/(customer)/services')}
              style={styles.serviceBanner}
            >
              <View style={styles.serviceIcon}>
                <Ionicons
                  name="construct-outline"
                  size={22}
                  color={BrandColors.navy}
                />
              </View>
              <View style={styles.serviceTextWrap}>
                <Text style={styles.serviceTitle}>
                  Need Installation or Filter Replacement?
                </Text>
                <Text style={styles.serviceSub}>
                  Book a certified Califnco technician visit.
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={BrandColors.navy}
              />
            </Pressable>
          </View>
        </ScrollView>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 32 },
  sectionPad: { paddingHorizontal: 16, marginBottom: 16 },
  promoList: { paddingHorizontal: 16, paddingBottom: 18, gap: 12 },
  promoCard: {
    width: 320,
    backgroundColor: BrandColors.navy,
    borderRadius: Radii.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    overflow: 'hidden',
  },
  promoCopy: { flex: 1 },
  promoPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  promoPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: BrandColors.accentLight,
    letterSpacing: 0.8,
  },
  promoTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', lineHeight: 22 },
  promoSub: { fontSize: 12, color: '#CBD5E1', marginTop: 5, lineHeight: 17 },
  promoBtn: { marginTop: 12, minHeight: 38, alignSelf: 'flex-start', paddingHorizontal: 14 },
  promoImg: {
    width: 90,
    height: 128,
    borderRadius: Radii.lg,
    backgroundColor: BrandColors.navyLight,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 10,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: BrandColors.navy },
  seeAll: { fontSize: 13, fontWeight: '700', color: BrandColors.accent },
  horizontalList: { paddingHorizontal: 16, paddingBottom: 14, gap: 10 },
  gridWrap: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCol: { width: '48.4%' },
  serviceBanner: {
    backgroundColor: BrandColors.primarySoft,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  serviceIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: BrandColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTextWrap: { flex: 1 },
  serviceTitle: { fontSize: 13, fontWeight: '800', color: BrandColors.navy },
  serviceSub: { fontSize: 12, color: BrandColors.inkMuted, marginTop: 2 },
});
