import { Tabs } from 'expo-router'
import { BottomTabBar, type BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { Colors } from '@/lib/theme'
import { useCartStore } from '@/lib/store'

function CartAwareTabBar(props: BottomTabBarProps) {
  const totalItems = useCartStore((s) => s.totalItems)
  const totalPrice = useCartStore((s) => s.totalPrice)
  const currentRoute = props.state.routes[props.state.index]?.name
  const showCartSummary = totalItems > 0 && currentRoute !== 'cart'

  return (
    <View style={styles.tabBarContainer}>
      {showCartSummary && (
        <TouchableOpacity
          style={styles.cartSummary}
          onPress={() => props.navigation.navigate('cart')}
          accessibilityRole="button"
          accessibilityLabel={`View cart, ${totalItems} items, KES ${totalPrice.toLocaleString()}`}
        >
          <View style={styles.cartSummaryIcon}>
            <Feather name="shopping-bag" size={18} color={Colors.primary} />
            <View style={styles.cartSummaryBadge}>
              <Text style={styles.cartSummaryBadgeText}>{totalItems > 99 ? '99+' : totalItems}</Text>
            </View>
          </View>
          <View style={styles.cartSummaryCopy}>
            <Text style={styles.cartSummaryTitle}>Cart ready</Text>
            <Text style={styles.cartSummarySubtitle}>
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · KES {totalPrice.toLocaleString()}
            </Text>
          </View>
          <Text style={styles.cartSummaryAction}>View cart</Text>
          <Feather name="chevron-right" size={18} color={Colors.primary} />
        </TouchableOpacity>
      )}
      <BottomTabBar {...props} />
    </View>
  )
}

function CartTabIcon({ color, size }: { color: string; size: number }) {
  const totalItems = useCartStore((s) => s.totalItems)
  return (
    <View>
      <Feather name="shopping-cart" size={size} color={color} />
      {totalItems > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{totalItems > 99 ? '99+' : totalItems}</Text>
        </View>
      )}
    </View>
  )
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CartAwareTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.text.muted,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopWidth: 0,
          paddingBottom: 10,
          paddingTop: 8,
          height: 70,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.08,
          shadowRadius: 16,
          elevation: 16,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: 2,
        },
        headerStyle: {
          backgroundColor: Colors.primary,
          shadowColor: 'transparent',
          elevation: 0,
        },
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 20,
          color: Colors.text.white,
        },
        headerShadowVisible: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Shop',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Feather name="home" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Explore',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Feather name="search" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          headerTitle: 'My Cart',
          tabBarIcon: ({ color, size }) => (
            <CartTabIcon color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          headerTitle: 'My Orders',
          tabBarIcon: ({ color, size }) => (
            <Feather name="package" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'My Profile',
          tabBarIcon: ({ color, size }) => (
            <Feather name="user" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  tabBarContainer: {
    backgroundColor: Colors.background,
  },
  cartSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#FFF7F1',
    borderWidth: 1,
    borderColor: '#F6D6C1',
  },
  cartSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  cartSummaryBadge: {
    position: 'absolute',
    top: -4,
    right: -5,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  cartSummaryBadgeText: {
    color: Colors.text.white,
    fontSize: 9,
    fontWeight: '700',
  },
  cartSummaryCopy: {
    flex: 1,
    marginLeft: 10,
  },
  cartSummaryTitle: {
    color: Colors.text.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  cartSummarySubtitle: {
    color: Colors.text.tertiary,
    fontSize: 11,
    marginTop: 2,
  },
  cartSummaryAction: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginRight: 2,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.background,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
})
