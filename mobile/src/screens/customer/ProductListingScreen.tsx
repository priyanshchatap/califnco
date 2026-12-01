import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { CategoryCard } from '@/components/CategoryCard';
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

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating';

const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  price_asc: 'Price: Low → High',
  price_desc: 'Price: High → Low',
  rating: 'Top Rated',
};

export function ProductListingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const { isFirebaseConfigured } = useAuth();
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

  const selectedCategory: 'all' | ProductCategory =
    params.category && params.category in CATEGORY_LABELS
      ? (params.category as ProductCategory)
      : 'all';

  const [localSearch, setLocalSearch] = useState<string | null>(null);
  const searchQuery = localSearch ?? params.q ?? '';
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredAndSorted = useMemo(() => {
    if (!products) return [];
    const needle = searchQuery.trim().toLowerCase();

    const filtered = products.filter((p) => {
      const catMatch =
        selectedCategory === 'all' || p.category === selectedCategory;
      const textMatch =
        !needle ||
        p.name.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle) ||
        p.sku.toLowerCase().includes(needle) ||
        p.specifications.highlights.some((s) => s.toLowerCase().includes(needle));
      return catMatch && textMatch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') return a.customerPrice - b.customerPrice;
      if (sortBy === 'price_desc') return b.customerPrice - a.customerPrice;
      if (sortBy === 'rating') {
        return (b.rating ?? 4.5) - (a.rating ?? 4.5);
      }
      if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleSelectCategory = (next: 'all' | ProductCategory) => {
    router.setParams({ category: next === 'all' ? '' : next });
  };

  const handleAdd = (product: CatalogProduct) => {
    addToCart(product, 1, 'customer');
    Alert.alert('Added to Cart', `${product.name} added to your cart.`);
  };

  return (
    <ScreenContainer>
      <AppHeader title="Water Purifiers" subtitle="Live Firestore catalog" />

      {!isFirebaseConfigured ? (
        <View style={styles.controls}>
          <FirebaseConfigBanner />
        </View>
      ) : null}

      <View style={styles.controls}>
        <SearchBar
          value={searchQuery}
          onChangeText={setLocalSearch}
          placeholder="Search by model, RO, UV, TDS..."
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <CategoryCard
            compact
            label="All"
            icon="apps-outline"
            active={selectedCategory === 'all'}
            onPress={() => handleSelectCategory('all')}
          />
          {(Object.entries(CATEGORY_LABELS) as [ProductCategory, string][]).map(
            ([key, label]) => (
              <CategoryCard
                key={key}
                compact
                label={label}
                icon={CATEGORY_ICONS[key] as keyof typeof Ionicons.glyphMap}
                active={selectedCategory === key}
                onPress={() => handleSelectCategory(key)}
              />
            )
          )}
        </ScrollView>

        <View style={styles.sortBar}>
          <Text style={styles.countText}>
            {filteredAndSorted.length} product(s)
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortChips}
          >
            {(Object.entries(SORT_LABELS) as [SortOption, string][]).map(
              ([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setSortBy(key)}
                  style={[
                    styles.sortChip,
                    sortBy === key ? styles.sortChipActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.sortChipText,
                      sortBy === key ? styles.sortChipTextActive : null,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              )
            )}
          </ScrollView>
        </View>
      </View>

      {isFirebaseConfigured && loading ? (
        <LoadingView message="Loading purifier catalog..." />
      ) : null}
      {isFirebaseConfigured && error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : null}

      {!isFirebaseConfigured ? (
        <EmptyView
          icon="cloud-offline-outline"
          title="Firebase not configured"
          description="Set EXPO_PUBLIC_FIREBASE_* in mobile/.env to fetch products from Cloud Firestore."
        />
      ) : null}

      {isFirebaseConfigured && !loading && !error && filteredAndSorted.length === 0 ? (
        <EmptyView
          icon="water-outline"
          title="No matching purifiers"
          description="Try clearing your search keywords or switching category filters."
          actionLabel="Reset All Filters"
          onAction={() => {
            router.setParams({ category: '', q: '' });
            setLocalSearch('');
            setSortBy('featured');
          }}
        />
      ) : null}

      {isFirebaseConfigured && !loading && !error && filteredAndSorted.length > 0 ? (
        <FlatList
          data={filteredAndSorted}
          keyExtractor={(item) => item.productId}
          numColumns={2}
          columnWrapperStyle={styles.columnWrap}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductCard
                product={item}
                variant="grid"
                onPress={() => router.push(`/product/${item.productId}`)}
                onAdd={() => handleAdd(item)}
              />
            </View>
          )}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  controls: { paddingHorizontal: 16, gap: 10, paddingBottom: 6 },
  filterRow: { gap: 8, paddingVertical: 2 },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  countText: { fontSize: 12, fontWeight: '700', color: BrandColors.inkSubtle },
  sortChips: { gap: 6 },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  sortChipActive: {
    backgroundColor: BrandColors.primarySoft,
    borderColor: BrandColors.accent,
  },
  sortChipText: { fontSize: 11, fontWeight: '600', color: BrandColors.inkMuted },
  sortChipTextActive: { color: BrandColors.navy, fontWeight: '700' },
  columnWrap: { justifyContent: 'space-between' },
  gridContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  gridItem: { width: '48.4%' },
});
