import { useEffect, useState } from 'react'
import { Dimensions } from 'react-native'
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAuthStore, useProductsStore, useCartStore } from '@/lib/store'
import { Product, Category, ServiceLite } from '@/types'
import api from '@/lib/api'
import { Colors, PLACEHOLDER_IMAGE } from '@/lib/theme'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
import { ProductCard } from '@/components/ProductCard'

export default function HomeScreen() {
  const router = useRouter()
  const { featuredProducts, categories, setFeaturedProducts, setCategories, isLoading, setLoading } = useProductsStore()
  const { addItem } = useCartStore()
  const { isAuthenticated } = useAuthStore()
  const [clearanceProducts, setClearanceProducts] = useState<Product[]>([])
  const [featuredServices, setFeaturedServices] = useState<ServiceLite[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [hasLoadError, setHasLoadError] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [productsResult, categoriesResult, clearanceResult, servicesResult] = await Promise.allSettled([
        api.getProducts({ limit: 12 }),
        api.getCategories(),
        api.getProducts({ clearance: true, limit: 8 }),
        api.getServices({ limit: 8 }),
      ])
      if (productsResult.status === 'rejected') console.error('Failed to load products:', productsResult.reason)
      if (categoriesResult.status === 'rejected') console.error('Failed to load categories:', categoriesResult.reason)
      if (clearanceResult.status === 'rejected') console.error('Failed to load clearance deals:', clearanceResult.reason)
      if (servicesResult.status === 'rejected') console.error('Failed to load services:', servicesResult.reason)

      if (productsResult.status === 'fulfilled') {
        setFeaturedProducts(productsResult.value.products || [])
      }
      if (categoriesResult.status === 'fulfilled') {
        const categoriesResponse = categoriesResult.value
        if (categoriesResponse.categories) setCategories(categoriesResponse.categories)
        else if (Array.isArray(categoriesResponse)) setCategories(categoriesResponse)
      }
      if (clearanceResult.status === 'fulfilled') {
        setClearanceProducts(clearanceResult.value.products || [])
      }
      if (servicesResult.status === 'fulfilled') {
        setFeaturedServices(servicesResult.value.services || [])
      }
      setHasLoadError(
        productsResult.status === 'rejected' ||
        categoriesResult.status === 'rejected' ||
        clearanceResult.status === 'rejected' ||
        servicesResult.status === 'rejected'
      )
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  const handleAddToCart = async (product: Product) => {
    addItem({
      id: `cart-${product.id}-${Date.now()}`,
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
      { text: 'Keep browsing', style: 'cancel' },
      { text: 'View cart', onPress: () => router.push('/(tabs)/cart') },
    ])
  }

  const renderProductCard = ({ item }: { item: Product }) => {
    return (
      <ProductCard
        product={item}
        variant="featured"
        onPress={(product) => router.push(`/product/${product.id}`)}
        onAddToCart={handleAddToCart}
      />
    )
  }

  const renderCategoryCard = ({ item }: { item: Category }) => (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => router.push(`/search?categoryName=${encodeURIComponent(item.name)}`)}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: item.imageUrl || PLACEHOLDER_IMAGE }}
        style={styles.categoryImage}
        resizeMode="cover"
      />
      <View style={styles.categoryOverlay}>
        <Text style={styles.categoryName} numberOfLines={2}>{item.name}</Text>
      </View>
    </TouchableOpacity>
  )

  const renderServiceCard = ({ item }: { item: ServiceLite }) => (
    <TouchableOpacity
      style={styles.serviceCard}
      onPress={() => router.push({ pathname: '/services/[id]', params: { id: item.id } })}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: item.images?.[0] || PLACEHOLDER_IMAGE }}
        style={styles.serviceImage}
        resizeMode="cover"
      />
      <View style={styles.serviceInfo}>
        <Text style={styles.serviceCategory} numberOfLines={1}>{item.category}</Text>
        <Text style={styles.serviceName} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.serviceProvider} numberOfLines={1}>{item.provider.businessName}</Text>
        <View style={styles.serviceMeta}>
          <Text style={styles.servicePrice}>KES {item.price.toLocaleString()}</Text>
          {item.averageRating > 0 && (
            <Text style={styles.serviceRating}>★ {item.averageRating.toFixed(1)}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  )

  if (isLoading && featuredProducts.length === 0) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Enkaji...</Text>
      </SafeAreaView>
    )
  }

  return (
    <View style={styles.outerContainer}>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Hero Header */}
        <SafeAreaView edges={['top']} style={styles.heroSection}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroGreeting}>GOODS · CLEARANCE · SERVICES</Text>
              <Text style={styles.heroTitle}>Find what you need.</Text>
            </View>
            <TouchableOpacity
              style={styles.notifButton}
              onPress={() => router.push('/profile')}
            >
              <Feather name="bell" size={22} color={Colors.text.white} />
            </TouchableOpacity>
          </View>

          {/* Search Bar in Hero */}
          <TouchableOpacity
            style={styles.heroSearch}
            onPress={() => router.push('/search')}
            activeOpacity={0.85}
          >
            <Feather name="search" size={18} color={Colors.text.tertiary} />
            <Text style={styles.heroSearchPlaceholder}>Search goods, deals and services</Text>
            <View style={styles.heroSearchFilter}>
              <Feather name="sliders" size={16} color={Colors.primary} />
            </View>
          </TouchableOpacity>

          <Text style={styles.heroDescription}>
            Discover local expertise and good-value stock from businesses across Kenya.
          </Text>
        </SafeAreaView>

        {hasLoadError && (
          <View style={styles.loadError}>
            <Text style={styles.loadErrorText}>Some sections could not load.</Text>
            <TouchableOpacity onPress={() => void loadData()}>
              <Text style={styles.loadErrorAction}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.discoveryRow}>
          <TouchableOpacity
            style={[styles.discoveryCard, styles.clearanceDiscoveryCard]}
            onPress={() => router.push('/search?mode=clearance')}
            activeOpacity={0.9}
          >
            <View style={styles.discoveryIcon}>
              <Feather name="tag" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.discoveryTitle}>Clearance deals</Text>
            <Text style={styles.discoverySubtitle}>Limited stock, better prices</Text>
            <Feather name="arrow-up-right" size={16} color={Colors.primary} style={styles.discoveryArrow} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.discoveryCard, styles.servicesDiscoveryCard]}
            onPress={() => router.push('/search?mode=services')}
            activeOpacity={0.9}
          >
            <View style={styles.discoveryIcon}>
              <Feather name="tool" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.discoveryTitle}>Find a service</Text>
            <Text style={styles.discoverySubtitle}>Book trusted local pros</Text>
            <Feather name="arrow-up-right" size={16} color={Colors.primary} style={styles.discoveryArrow} />
          </TouchableOpacity>
        </View>

        {/* Categories */}
        {categories.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Shop by Category</Text>
              <TouchableOpacity onPress={() => router.push('/search')}>
                <Text style={styles.seeAllText}>See all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={categories.slice(0, 8)}
              renderItem={renderCategoryCard}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        )}

        {clearanceProducts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Clearance finds</Text>
                <Text style={styles.sectionSubtitle}>Limited stock, listed by sellers</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/search?mode=clearance')}>
                <Text style={styles.seeAllText}>See all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={clearanceProducts.slice(0, 8)}
              renderItem={renderProductCard}
              keyExtractor={(item) => `${item.id}-clearance`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        )}

        {featuredServices.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Services near you</Text>
                <Text style={styles.sectionSubtitle}>Book help from local professionals</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/search?mode=services')}>
                <Text style={styles.seeAllText}>See all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={featuredServices.slice(0, 8)}
              renderItem={renderServiceCard}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Everyday goods</Text>
              <Text style={styles.sectionSubtitle}>Browse products from Enkaji sellers</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/search')}>
              <Text style={styles.seeAllText}>See all</Text>
            </TouchableOpacity>
          </View>
          {featuredProducts.length > 0 ? (
            <FlatList
              horizontal
              data={featuredProducts.slice(0, 8)}
              renderItem={renderProductCard}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          ) : (
            <View style={styles.emptyProducts}>
              <Text style={styles.emptyProductsText}>No products available yet</Text>
            </View>
          )}
        </View>

        {/* Value Props */}
        <View style={styles.valueSection}>
          <Text style={styles.sectionTitle}>Why Enkaji?</Text>
          <View style={styles.valueGrid}>
            {[
              { icon: 'shield', title: 'Secure Payments', desc: 'Protected by Paystack & escrow', color: '#10B981' },
              { icon: 'briefcase', title: 'Local expertise', desc: 'Find services for everyday needs', color: '#3B82F6' },
              { icon: 'tag', title: 'Clearance stock', desc: 'Discover limited seller listings', color: '#F36A1B' },
              { icon: 'shopping-bag', title: 'Useful goods', desc: 'Browse products from local sellers', color: Colors.primary },
            ].map((item, i) => (
              <View key={i} style={styles.valueCard}>
                <View style={[styles.valueIconBg, { backgroundColor: item.color + '18' }]}>
                  <Feather name={item.icon as any} size={20} color={item.color} />
                </View>
                <Text style={styles.valueTitle}>{item.title}</Text>
                <Text style={styles.valueDesc}>{item.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Become a Seller CTA */}
        <View style={styles.sellerCTA}>
          <View style={styles.sellerCTAContent}>
            <View>
              <Text style={styles.sellerCTATitle}>Sell on Enkaji</Text>
              <Text style={styles.sellerCTAText}>List your goods or offer a service</Text>
            </View>
            <TouchableOpacity
              style={styles.sellerCTABtn}
              onPress={() => router.push('/profile')}
            >
              <Text style={styles.sellerCTABtnText}>Get Started</Text>
              <Feather name="arrow-right" size={14} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
  },
  loadingText: {
    marginTop: 12,
    color: Colors.text.secondary,
    fontSize: 14,
  },
  // Hero
  heroSection: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingTop: 8,
  },
  heroGreeting: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
    marginBottom: 2,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.text.white,
    letterSpacing: -0.5,
  },
  notifButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  heroSearchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.muted,
    marginLeft: 8,
  },
  heroSearchFilter: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroDescription: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    lineHeight: 19,
  },
  loadError: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFF1E7',
  },
  loadErrorText: {
    color: Colors.text.secondary,
    fontSize: 12,
  },
  loadErrorAction: {
    color: Colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  discoveryRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 16,
  },
  discoveryCard: {
    flex: 1,
    minHeight: 132,
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  clearanceDiscoveryCard: {
    backgroundColor: '#FFF8F2',
  },
  servicesDiscoveryCard: {
    backgroundColor: '#F7F9FC',
  },
  discoveryIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  discoveryTitle: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  discoverySubtitle: {
    color: Colors.text.tertiary,
    fontSize: 11,
    lineHeight: 15,
    paddingRight: 8,
  },
  discoveryArrow: {
    position: 'absolute',
    right: 12,
    top: 14,
  },
  // Sections
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  sectionSubtitle: {
    color: Colors.text.tertiary,
    fontSize: 12,
    marginTop: 3,
  },
  seeAllText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
  },
  horizontalList: {
    paddingRight: 16,
  },
  // Category Card
  categoryCard: {
    width: SCREEN_WIDTH < 400 ? 100 : 110,
    height: 90,
    borderRadius: 14,
    overflow: 'hidden',
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.backgroundLight,
  },
  categoryOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(211, 85, 26, 0.42)',
    justifyContent: 'flex-end',
    padding: 8,
  },
  categoryName: {
    color: Colors.text.white,
    fontWeight: '700',
    fontSize: 11,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  serviceCard: {
    width: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.background,
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  serviceImage: {
    width: '100%',
    height: 118,
    backgroundColor: Colors.backgroundLight,
  },
  serviceInfo: {
    padding: 12,
  },
  serviceCategory: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  serviceName: {
    color: Colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
    minHeight: 36,
  },
  serviceProvider: {
    color: Colors.text.tertiary,
    fontSize: 11,
    marginTop: 4,
  },
  serviceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  servicePrice: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  serviceRating: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontWeight: '600',
  },
  emptyProducts: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyProductsText: {
    fontSize: 14,
    color: Colors.text.muted,
  },
  // Value Props
  valueSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  valueGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
    gap: 10,
  },
  valueCard: {
    width: '47.5%',
    backgroundColor: Colors.background,
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  valueIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  valueTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  valueDesc: {
    fontSize: 11,
    color: Colors.text.tertiary,
    lineHeight: 15,
  },
  // Seller CTA
  sellerCTA: {
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: Colors.primary + '10',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    padding: 18,
  },
  sellerCTAContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sellerCTATitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  sellerCTAText: {
    fontSize: 12,
    color: Colors.text.tertiary,
  },
  sellerCTABtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.text.white,
    borderWidth: 2,
    borderColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  sellerCTABtnText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
})
