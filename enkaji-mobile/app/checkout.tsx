"use client"

import { useState, useEffect } from "react"
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  StatusBar,
  Image,
  Platform,
} from "react-native"
import { useRouter } from "expo-router"
import { Feather } from "@expo/vector-icons"
import { useCartStore } from "@/lib/store"
import { useAuth, useUser } from "@clerk/clerk-expo"
import api from "@/lib/api"
import { Colors, PLACEHOLDER_IMAGE } from "@/lib/theme"

export default function CheckoutScreen() {
  const router = useRouter()
  const { isSignedIn } = useAuth()
  const { user: clerkUser } = useUser()
  const { items, totalItems, totalPrice, totalWeight } = useCartStore()

  const [isProcessing, setIsProcessing] = useState(false)
  const [shippingCost, setShippingCost] = useState(0)
  const [selectedShippingOption, setSelectedShippingOption] = useState<string | null>(null)
  const [shippingLoading, setShippingLoading] = useState(false)
  const orderTotal = totalPrice + shippingCost
  const [shippingAddress, setShippingAddress] = useState({
    firstName: "",
    lastName: "",
    address1: "",
    address2: "",
    city: "",
    state: "",
    postalCode: "",
    phone: "",
    country: "Kenya",
  })

  useEffect(() => {
    const checkServerAuth = async () => {
      try {
        await api.checkAuth()
      } catch {
        Alert.alert(
          "Session Expired",
          "Please sign in again to continue.",
          [
            { text: "Cancel", onPress: () => router.back() },
            { text: "Sign In", onPress: () => router.replace("/(auth)/sign-in") },
          ]
        )
      }
    }
    if (!isSignedIn) {
      Alert.alert(
        "Sign In Required",
        "Please sign in to place an order.",
        [
          { text: "Cancel", onPress: () => router.back() },
          { text: "Sign In", onPress: () => router.replace("/(auth)/sign-in") },
        ]
      )
    } else {
      checkServerAuth()
    }
  }, [isSignedIn])

  useEffect(() => {
    if (clerkUser) {
      setShippingAddress((prev) => ({
        ...prev,
        firstName: prev.firstName || clerkUser.firstName || "",
        lastName: prev.lastName || clerkUser.lastName || "",
        phone: prev.phone || (clerkUser.phoneNumbers?.[0]?.phoneNumber ?? ""),
      }))
    }
  }, [clerkUser])

  const handleCalculateShipping = async () => {
    if (!shippingAddress.country || !shippingAddress.city.trim()) {
      Alert.alert("Delivery address required", "Add your city before calculating delivery.")
      return
    }

    setShippingLoading(true)
    setSelectedShippingOption(null)
    try {
      const response = await api.calculateShipping({
        items: items.map((item) => ({
          id: item.productId,
          weight: item.product?.weight ? Number(item.product.weight) : 1,
          value: Number(item.product?.price || 0) * item.quantity,
        })),
        destination: {
          country: shippingAddress.country,
          city: shippingAddress.city,
          state: shippingAddress.state,
        },
      })
      const shipping = response.data?.shipping
      const recommendedId = shipping?.recommendedId
      const recommended = shipping?.options?.find((option: { id: string }) => option.id === recommendedId)
      if (!response.success || !recommended) {
        throw new Error("No delivery option is available for this address")
      }
      setSelectedShippingOption(recommended.id)
      setShippingCost(Number(recommended.price))
    } catch (error: any) {
      Alert.alert("Shipping unavailable", error?.message || "Please try again.")
    } finally {
      setShippingLoading(false)
    }
  }

  const handlePlaceOrder = async () => {
    if (!selectedShippingOption || shippingLoading) {
      Alert.alert("Calculate delivery", "Calculate delivery for your address before paying.")
      return
    }

    if (
      !shippingAddress.firstName ||
      !shippingAddress.lastName ||
      !shippingAddress.address1 ||
      !shippingAddress.city ||
      !shippingAddress.phone
    ) {
      Alert.alert("Error", "Please fill in all required shipping details")
      return
    }

    if (items.length === 0) {
      Alert.alert("Error", "Your cart is empty")
      return
    }

    setIsProcessing(true)
    try {
      const checkoutData = {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product?.price || 0,
        })),
        shippingAddress: {
          firstName: shippingAddress.firstName,
          lastName: shippingAddress.lastName,
          address: shippingAddress.address1,
          address2: shippingAddress.address2,
          city: shippingAddress.city,
          state: shippingAddress.state,
          zipCode: shippingAddress.postalCode,
          phone: shippingAddress.phone,
          country: shippingAddress.country,
        },
        selectedShippingOption,
        paymentMethod: "PAYSTACK",
      }

      const response = await api.initiateCheckoutPayment(checkoutData)

      const result = response as any
      if (result?.success && (result.redirectUrl || result.redirect_url)) {
        router.push({
          pathname: "/payment-webview",
          params: { url: result.redirectUrl || result.redirect_url, paymentReference: result.paymentReference },
        })
      } else {
        throw new Error(result?.error || "Failed to initiate payment")
      }
    } catch (error: any) {
      console.error("Order error:", error)
      const message =
        error?.response?.data?.error || error.message || "Failed to place order. Please try again."
      Alert.alert("Error", message)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="relative pb-4">
          <View style={styles.headerBackground}>
            <View className="absolute top-0 right-0 h-32 w-32 bg-secondary opacity-50 rounded-full blur-[100px]" />
            <View className="absolute bottom-0 left-0 h-40 w-40 bg-secondary/20 rounded-full blur-[100px]" />
            <View style={styles.headerContent}>
              <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                <Feather className="w-5 h-5 text-white" name="arrow-left" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Checkout</Text>
              <View style={styles.headerSpacer} />
            </View>
          </View>
        </View>

        {/* Order Summary */}
        <View style={styles.summarySection}>
          <View style={styles.summaryHeader}>
            <Feather name="shopping-bag" size={18} color={Colors.primary} />
            <Text style={styles.summaryTitle}>Order Summary</Text>
          </View>
          <View style={styles.summaryItems}>
            {items.map((item) => (
              <View key={item.id} style={styles.summaryItem}>
                <View style={styles.summaryItemImage}>
                  <Image
                    src={item.product?.images?.[0] || PLACEHOLDER_IMAGE}
                    style={styles.summaryImage}
                  />
                </View>
                <View style={styles.summaryItemInfo}>
                  <Text style={styles.summaryItemName}>
                    {item.product?.name || "Product"}
                    {item.quantity > 1 && ` ×${item.quantity}`}
                  </Text>
                  <Text style={styles.summaryItemPrice}>
                    KES {(item.product?.price || 0) * item.quantity}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>KES {totalPrice.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping</Text>
            <Text style={styles.summaryValue}>
              {selectedShippingOption ? `KES ${shippingCost.toLocaleString()}` : "Calculate delivery"}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>VAT (16%, included)</Text>
            <Text style={styles.summaryValue}>Included</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>KES {orderTotal.toLocaleString()}</Text>
          </View>
        </View>

        {/* Shipping Address */}
        <View style={styles.addressSection}>
          <View style={styles.sectionHeader}>
            <Feather name="map-pin" size={18} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Delivery Address</Text>
          </View>
          <View style={styles.addressItem}>
            <View style={styles.addressInfo}>
              <Text style={styles.addressName}>
                {shippingAddress.firstName} {shippingAddress.lastName}
              </Text>
              <Text style={styles.addressText}>{shippingAddress.address1}</Text>
              <Text style={styles.addressText}>
                {shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}
              </Text>
              <Text style={styles.addressText}>{shippingAddress.country}</Text>
            </View>
            <TouchableOpacity style={styles.addressEdit} onPress={() => router.push("/shipping-addresses")}>
              <Feather name="edit-2" size={16} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Calculate delivery price for this address"
            disabled={shippingLoading}
            onPress={handleCalculateShipping}
            style={{ backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 16, opacity: shippingLoading ? 0.65 : 1 }}
          >
            <Text style={{ color: Colors.text.white, fontWeight: "700" }}>
              {shippingLoading ? "Calculating delivery…" : selectedShippingOption ? "Refresh delivery price" : "Calculate delivery"}
            </Text>
          </TouchableOpacity>

          {/* Payment Method */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Feather name="credit-card" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Payment Method</Text>
            </View>
            <View style={styles.paymentOption}>
              <View style={styles.paymentIconContainer}>
                <Feather name="credit-card" size={20} color={Colors.text.white} />
              </View>
              <View style={styles.paymentMethodText}>
                <Text style={styles.paymentMethodTitle}>Paystack</Text>
                <Text style={styles.paymentMethodDesc}>
                  Credit/Debit Card, Mobile Money, USSD
                </Text>
              </View>
              <Text style={styles.paymentSelect}>Pay &gt;</Text>
            </View>
            <View style={styles.paymentInfo}>
              <Feather name="shield" size={16} color={Colors.primary} />
              <Text style={styles.paymentInfoText}>
                Secure payment powered by Paystack
              </Text>
            </View>
          </View>
        </View>

        {/* Place Order Button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[
              styles.placeOrderButton,
              isProcessing && styles.placeOrderButtonDisabled,
            ]}
            onPress={handlePlaceOrder}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color={Colors.text.white} />
            ) : (
              <>
                <Feather name="lock" size={18} color={Colors.text.white} />
                <Text style={styles.placeOrderButtonText}>Pay Now</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
  },
  scrollView: {
    flex: 1,
  },
  headerBackground: {
    backgroundColor: Colors.primary,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
    paddingBottom: 24,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.text.white,
  },
  headerSpacer: {
    width: 32,
  },
  summarySection: {
    backgroundColor: Colors.background,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text.primary,
    marginLeft: 8,
  },
  summaryImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
  },
  summaryItems: {
    padding: 16,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryItemImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryItemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  summaryItemName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text.primary,
    lineHeight: 18,
  },
  summaryItemPrice: {
    fontSize: 14,
    color: Colors.text.primary,
    fontWeight: "500",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  summaryRowTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  summaryLabel: {
    fontSize: 15,
    color: Colors.text.secondary,
  },
  summaryValue: {
    fontSize: 15,
    color: Colors.text.primary,
    fontWeight: "500",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 14,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text.primary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.primary,
  },
  addressSection: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  section: {
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text.primary,
  },
  addressItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addressInfo: {
    flex: 1,
  },
  addressName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text.primary,
  },
  addressText: {
    fontSize: 13,
    color: Colors.text.secondary,
  },
  addressEdit: {
    padding: 8,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
  },
  paymentIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: "center",
    alignItems: "center",
  },
  paymentMethodText: {
    flex: 1,
  },
  paymentMethodTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.text.primary,
  },
  paymentMethodDesc: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  paymentSelect: {
    color: Colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  paymentInfo: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
  },
  paymentInfoText: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingBottom: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  placeOrderButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  placeOrderButtonDisabled: {
    opacity: 0.7,
  },
  placeOrderButtonText: {
    color: Colors.text.white,
    fontSize: 17,
    fontWeight: "700",
  },
})
