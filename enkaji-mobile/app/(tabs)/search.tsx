import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore, useCartStore } from '@/lib/store'
import { Colors, PLACEHOLDER_IMAGE } from '@/lib/theme'
import api from '@/lib/api'
import { Product, ServiceLite } from '@/types'

type ExploreMode = 'products' | 'services' | 'clearance'

const MODES: Array<{ value: ExploreMode; label: string; icon: keyof typeof Feather.glyphMap }> = [
  { value: 'products', label: 'Goods', icon: 'shopping-bag' },
  { value: 'clearance', label: 'Deals', icon: 'tag' },
  { value: 'services', label: 'Services', icon: 'tool' },
]

const PRODUCT_CATEGORIES = [
  { label: 'All goods', value: '' },
  { label: 'Electronics', value: 'Electronics' },
  { label: 'Fashion', value: 'Fashion' },
  { label: 'Home', value: 'Home' },
  { label: 'Agriculture', value: 'Agriculture' },
  { label: 'Food', value: 'Food' },
]

const SERVICE_CATEGORIES = [
  { label: 'All services', value: '' },
  { label: 'Home', value: 'Home' },
  { label: 'Beauty', value: 'Beauty' },
  { label: 'Repairs', value: 'Repair' },
  { label: 'Health', value: 'Health' },
  { label: 'Events', value: 'Event' },
  { label: 'Education', value: 'Education' },
]

const SORT_OPTIONS = [
  { label: 'Newest', value: 'newest' },
  { label: 'Price: low to high', value: 'price-low' },
  { label: 'Price: high to low', value: 'price-high' },
  { label: 'Popular', value: 'popular' },
]

export default function SearchScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{
    mode?: string
    q?: string
    categoryName?: string
  }>()
  const modeFromRoute: ExploreMode =
    params.mode === 'services' || params.mode === 'clearance' ? params.mode : 'products'
  const [mode, setMode] = useState<ExploreMode>(modeFromRoute)
  const [searchQuery, setSearchQuery] = useState(params.q || '')
  const [activeFilter, setActiveFilter] = useState(params.categoryName || '')
  const [activeSort, setActiveSort] = useState('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState('')
  const [location, setLocation] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [services, setServices] = useState<ServiceLite[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [hasSearched, setHasSearched] = useState(Boolean(params.q))
  const [errorMessage, setErrorMessage] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const { addItem } = useCartStore()
  const { isAuthenticated } = useAuthStore()

  const categories = mode === 'services' ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES
  const activeFilters = Boolean(activeFilter || location || minPrice || maxPrice || minRating)

  useEffect(() => {
    setMode(modeFromRoute)
    if (params.q !== undefined) {
      setSearchQuery(params.q)
      setHasSearched(Boolean(params.q))
    }
    if (params.categoryName !== undefined) setActiveFilter(params.categoryName)
  }, [params.mode, params.q, params.categoryName])

  useEffect(() => {
    void loadResults(searchQuery)
  }, [mode, activeFilter, activeSort, minPrice, maxPrice, minRating, location])

  const loadResults = async (query = '') => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      if (mode === 'services') {
        const response = await api.getServices({
          search: query.trim() || undefined,
          category: activeFilter || undefined,
          location: location.trim() || undefined,
          limit: 24,
        })
        setServices(response.services || [])
        setProducts([])
      } else {
        const response = await api.getProducts({
          search: query.trim() || undefined,
          categoryName: activeFilter || undefined,
          sortBy: activeSort,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          minRating: minRating ? Number(minRating) : undefined,
          location: location.trim() || undefined,
          limit: 24,
          clearance: mode === 'clearance',
        })
        setProducts(response.products || [])
        setServices([])
      }
    } catch (error) {
      console.error('Explore results failed to load:', error)
      setErrorMessage('We could not load results. Check your connection and try again.')
      setProducts([])
      setServices([])
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const submitSearch = () => {
    setHasSearched(Boolean(searchQuery.trim()))
    void loadResults(searchQuery)
  }

  const changeMode = (nextMode: ExploreMode) => {
    setMode(nextMode)
    setActiveFilter('')
    setMinPrice('')
    setMaxPrice('')
    setMinRating('')
    setLocation('')
    setHasSearched(false)
  }

  const clearSearch = () => {
    setSearchQuery('')
    setHasSearched(false)
    void loadResults('')
  }

  const clearFilters = () => {
    setActiveFilter('')
    setMinPrice('')
    setMaxPrice('')
    setMinRating('')
    setLocation('')
  }

  const addProductToCart = async (product: Product) => {
    addItem({
      id: `mobile-${product.id}-${Date.now()}`,
      productId: product.id,
      product,
      quantity: 1,
      createdAt: new Date().toISOString(),
    })
    if (isAuthenticated) {
      void api.addToCart(product.id, 1).catch((error) => {
        console.warn('Could not sync cart item. It is still available in your cart on this device.', error)
      })
    }
    Alert.alert('Added to cart', `${product.name} is in your cart.`, [
      { text: 'Keep exploring', style: 'cancel' },
      { text: 'View cart', onPress: () => router.push('/(tabs)/cart') },
    ])
  }

  const renderProduct = ({ item }: { item: Product }) => {
    const discount =
      item.comparePrice && item.comparePrice > item.price
        ? Math.round(((item.comparePrice - item.price) / item.comparePrice) * 100)
        : 0

    return (
      <View style={styles.productCard}>
        <TouchableOpacity
          onPress={() => router.push(`/product/${item.id}`)}
          activeOpacity={0.9}
          accessibilityRole="button"
          accessibilityLabel={`View ${item.name}`}
        >
          <View style={styles.productImageWrap}>
            <Image
              source={{ uri: item.images?.[0] || PLACEHOLDER_IMAGE }}
              style={styles.productImage}
              resizeMode="cover"
            />
            {mode === 'clearance' ? (
              <View style={styles.dealBadge}>
                <Feather name="tag" size={11} color={Colors.text.white} />
                <Text style={styles.dealBadgeText}>CLEARANCE</Text>
              </View>
            ) : discount > 0 ? (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>-{discount}%</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.productInfo}>
            <Text style={styles.categoryLabel} numberOfLines={1}>
              {item.category?.name || 'Goods'}
            </Text>
            <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
            {mode === 'clearance' && item.clearanceReason ? (
              <Text style={styles.clearanceReason} numberOfLines={1}>{item.clearanceReason}</Text>
            ) : null}
            <View style={styles.priceRow}>
              <Text style={styles.price}>KES {item.price.toLocaleString()}</Text>
              {item.comparePrice && item.comparePrice > item.price ? (
                <Text style={styles.comparePrice}>KES {item.comparePrice.toLocaleString()}</Text>
              ) : null}
            </View>
            {item._count?.reviews ? (
              <Text style={styles.rating}>★ {item.avgRating?.toFixed(1) || '0.0'} · {item._count.reviews} reviews</Text>
            ) : null}
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.addButton, item.inventory <= 0 && styles.addButtonDisabled]}
          onPress={() => void addProductToCart(item)}
          disabled={item.inventory <= 0}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name} to cart`}
        >
          <Feather name="shopping-cart" size={15} color={Colors.text.white} />
          <Text style={styles.addButtonText}>{item.inventory > 0 ? 'Add to cart' : 'Out of stock'}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const renderService = ({ item }: { item: ServiceLite }) => (
    <TouchableOpacity
      style={styles.serviceCard}
      onPress={() => router.push(`/services/${item.id}` as any)}
      activeOpacity={0.9}
    >
      <View style={styles.serviceImageWrap}>
        <Image
          source={{ uri: item.images?.[0] || PLACEHOLDER_IMAGE }}
          style={styles.productImage}
          resizeMode="cover"
        />
        {item.provider.isVerified && (
          <View style={styles.verifiedBadge}>
            <Feather name="check" size={11} color={Colors.text.white} />
            <Text style={styles.verifiedText}>VERIFIED</Text>
          </View>
        )}
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.categoryLabel} numberOfLines={1}>{item.category}</Text>
        <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.providerName} numberOfLines={1}>{item.provider.businessName}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>KES {item.price.toLocaleString()}</Text>
          {item.averageRating > 0 && (
            <Text style={styles.rating}>★ {item.averageRating.toFixed(1)}</Text>
          )}
        </View>
        <Text style={styles.duration}>{item.duration} min · {item.city || item.county}</Text>
      </View>
    </TouchableOpacity>
  )

  const emptyState = (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Feather
          name={errorMessage ? 'wifi-off' : mode === 'services' ? 'tool' : 'search'}
          size={26}
          color={Colors.primary}
        />
      </View>
      <Text style={styles.emptyTitle}>
        {errorMessage || (mode === 'services'
          ? 'No services found'
          : mode === 'clearance'
            ? 'No clearance deals yet'
            : hasSearched
              ? 'No matching goods'
              : 'Nothing here just yet')}
      </Text>
      {!errorMessage && (
        <Text style={styles.emptyDescription}>
          {hasSearched
            ? 'Try another search or adjust your filters.'
            : mode === 'services'
              ? 'Try a different category or check back soon.'
              : 'Try another category or explore services instead.'}
        </Text>
      )}
      {errorMessage ? (
        <TouchableOpacity style={styles.retryButton} onPress={() => void loadResults(searchQuery)}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  )

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>DISCOVER ENKAJI</Text>
        <Text style={styles.title}>
          {mode === 'services' ? 'Find a service.' : mode === 'clearance' ? 'Shop clearance.' : 'Find good stock.'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'services'
            ? 'Connect with trusted professionals near you.'
            : mode === 'clearance'
              ? 'Limited seller stock, clearly priced.'
              : 'Search goods and discover local sellers.'}
        </Text>
        <View style={styles.searchBar}>
          <Feather name="search" size={19} color={Colors.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder={mode === 'services' ? 'Search services or providers' : 'Search products and categories'}
            placeholderTextColor={Colors.text.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={clearSearch} accessibilityLabel="Clear search">
              <Feather name="x-circle" size={19} color={Colors.text.muted} />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.searchSubmit} onPress={submitSearch} accessibilityLabel="Search">
            <Feather name="arrow-right" size={17} color={Colors.text.white} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.modePicker}>
        {MODES.map((item) => {
          const selected = mode === item.value
          return (
            <TouchableOpacity
              key={item.value}
              style={[styles.modeButton, selected && styles.modeButtonSelected]}
              onPress={() => changeMode(item.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Feather name={item.icon} size={15} color={selected ? Colors.text.white : Colors.text.tertiary} />
              <Text style={[styles.modeText, selected && styles.modeTextSelected]}>{item.label}</Text>
            </TouchableOpacity>
          )
        })}
      </View>

      <View style={styles.categoryScroll}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipContent}>
          {categories.map((item) => {
            const selected = activeFilter === item.value
            return (
              <TouchableOpacity
                key={`${mode}-${item.value || 'all'}`}
                style={[styles.categoryChip, selected && styles.categoryChipSelected]}
                onPress={() => setActiveFilter(item.value)}
              >
                <Text style={[styles.categoryChipText, selected && styles.categoryChipTextSelected]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      <View style={styles.resultsToolbar}>
        <View>
          <Text style={styles.resultsTitle}>
            {mode === 'services' ? 'Services' : mode === 'clearance' ? 'Clearance deals' : 'Goods'}
          </Text>
          <Text style={styles.resultsCount}>
            {mode === 'services' ? services.length : products.length} results
            {activeFilters ? ' · filters applied' : ''}
          </Text>
        </View>
        {mode !== 'services' && (
          <TouchableOpacity style={styles.filterButton} onPress={() => setShowFilters(true)}>
            <Feather name="sliders" size={15} color={activeFilters ? Colors.primary : Colors.text.secondary} />
            <Text style={[styles.filterButtonText, activeFilters && { color: Colors.primary }]}>Filter</Text>
            {activeFilters && <View style={styles.activeDot} />}
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Finding the right match...</Text>
        </View>
      ) : mode === 'services' ? (
        <FlatList
          key="services"
          data={services}
          renderItem={renderService}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={emptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true)
                void loadResults(searchQuery)
              }}
              tintColor={Colors.primary}
            />
          }
        />
      ) : (
        <FlatList
          key={mode}
          data={products}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={emptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                setIsRefreshing(true)
                void loadResults(searchQuery)
              }}
              tintColor={Colors.primary}
            />
          }
        />
      )}

      <Modal
        visible={showFilters}
        animationType="slide"
        transparent
        onRequestClose={() => setShowFilters(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowFilters(false)}>
          <Pressable style={styles.modal} onPress={(event) => event.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Refine results</Text>
                <Text style={styles.modalSubtitle}>Narrow down your search</Text>
              </View>
              <TouchableOpacity onPress={() => setShowFilters(false)} accessibilityLabel="Close filters">
                <Feather name="x" size={22} color={Colors.text.secondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Sort by</Text>
              <View style={styles.sortOptions}>
                {SORT_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[styles.sortChip, activeSort === option.value && styles.ratingChipSelected]}
                    onPress={() => setActiveSort(option.value)}
                  >
                    <Text style={[styles.ratingChipText, activeSort === option.value && styles.ratingChipTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Price range (KES)</Text>
              <View style={styles.priceInputs}>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Min"
                  placeholderTextColor={Colors.text.muted}
                  value={minPrice}
                  onChangeText={setMinPrice}
                  keyboardType="numeric"
                />
                <Text style={styles.rangeDash}>—</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Max"
                  placeholderTextColor={Colors.text.muted}
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  keyboardType="numeric"
                />
              </View>
            </View>
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Minimum rating</Text>
              <View style={styles.ratingOptions}>
                {['', '4', '3'].map((value) => (
                  <TouchableOpacity
                    key={value || 'any'}
                    style={[styles.ratingChip, minRating === value && styles.ratingChipSelected]}
                    onPress={() => setMinRating(value)}
                  >
                    <Text style={[styles.ratingChipText, minRating === value && styles.ratingChipTextSelected]}>
                      {value ? `${value}+ stars` : 'Any'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.filterSection}>
              <Text style={styles.filterLabel}>Seller location</Text>
              <TextInput
                style={styles.filterInput}
                placeholder="City or county"
                placeholderTextColor={Colors.text.muted}
                value={location}
                onChangeText={setLocation}
              />
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
                <Text style={styles.clearFiltersText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyFiltersButton}
                onPress={() => setShowFilters(false)}
              >
                <Text style={styles.applyFiltersText}>Show results</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  header: {
    backgroundColor: Colors.background,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
  },
  eyebrow: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: Colors.text.primary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 5,
  },
  subtitle: {
    color: Colors.text.tertiary,
    fontSize: 13,
    marginTop: 5,
    marginBottom: 16,
  },
  searchBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingLeft: 14,
    paddingRight: 6,
  },
  searchInput: {
    flex: 1,
    color: Colors.text.primary,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  searchSubmit: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  modePicker: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  modeButton: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: Colors.backgroundSecondary,
  },
  modeButtonSelected: {
    backgroundColor: Colors.primary,
  },
  modeText: {
    color: Colors.text.tertiary,
    fontSize: 12,
    fontWeight: '700',
  },
  modeTextSelected: {
    color: Colors.text.white,
  },
  categoryScroll: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  chipContent: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  categoryChipSelected: {
    backgroundColor: '#FFF1E7',
    borderColor: '#F6D6C1',
  },
  categoryChipText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryChipTextSelected: {
    color: Colors.primaryDark,
  },
  resultsToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  resultsTitle: {
    color: Colors.text.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  resultsCount: {
    color: Colors.text.tertiary,
    fontSize: 11,
    marginTop: 2,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  filterButtonText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  resultsList: {
    paddingHorizontal: 12,
    paddingBottom: 20,
    flexGrow: 1,
  },
  gridRow: {
    justifyContent: 'space-between',
  },
  productCard: {
    width: '48.5%',
    marginBottom: 12,
    backgroundColor: Colors.background,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  serviceCard: {
    width: '48.5%',
    marginBottom: 12,
    backgroundColor: Colors.background,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  productImageWrap: {
    position: 'relative',
  },
  serviceImageWrap: {
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  productImage: {
    width: '100%',
    height: 142,
    backgroundColor: Colors.backgroundLight,
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    borderRadius: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  discountText: {
    color: Colors.text.white,
    fontSize: 10,
    fontWeight: '800',
  },
  dealBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  dealBadgeText: {
    color: Colors.text.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  verifiedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    backgroundColor: '#15803D',
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  verifiedText: {
    color: Colors.text.white,
    fontSize: 8,
    fontWeight: '800',
  },
  productInfo: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 8,
  },
  categoryLabel: {
    color: Colors.primary,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  productName: {
    minHeight: 36,
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  clearanceReason: {
    color: Colors.text.tertiary,
    fontSize: 10,
    marginTop: 3,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 8,
  },
  price: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  comparePrice: {
    color: Colors.text.muted,
    fontSize: 10,
    textDecorationLine: 'line-through',
  },
  rating: {
    color: Colors.text.tertiary,
    fontSize: 10,
    marginTop: 5,
  },
  providerName: {
    color: Colors.text.tertiary,
    fontSize: 10,
    marginTop: 4,
  },
  duration: {
    color: Colors.text.tertiary,
    fontSize: 10,
    marginTop: 4,
  },
  addButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginHorizontal: 9,
    marginBottom: 9,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  addButtonText: {
    color: Colors.text.white,
    fontSize: 11,
    fontWeight: '700',
  },
  addButtonDisabled: {
    backgroundColor: Colors.text.muted,
  },
  emptyState: {
    flex: 1,
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#FFF1E7',
    marginBottom: 14,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDescription: {
    color: Colors.text.tertiary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  retryText: {
    color: Colors.text.white,
    fontSize: 12,
    fontWeight: '700',
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: Colors.text.tertiary,
    fontSize: 12,
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  modal: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: Colors.text.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: Colors.text.tertiary,
    fontSize: 12,
    marginTop: 3,
  },
  filterSection: {
    marginBottom: 18,
  },
  filterLabel: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  priceInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterInput: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    color: Colors.text.primary,
    backgroundColor: Colors.backgroundSecondary,
    fontSize: 13,
  },
  rangeDash: {
    color: Colors.text.muted,
  },
  ratingOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  sortOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sortChip: {
    width: '48%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  ratingChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  ratingChipSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FFF1E7',
  },
  ratingChipText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '600',
  },
  ratingChipTextSelected: {
    color: Colors.primaryDark,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  clearFiltersButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 13,
  },
  clearFiltersText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  applyFiltersButton: {
    flex: 2,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: Colors.primary,
  },
  applyFiltersText: {
    color: Colors.text.white,
    fontSize: 13,
    fontWeight: '700',
  },
})
