import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useRouter } from 'expo-router'
import { FontAwesome5 } from '@expo/vector-icons'
import { useOAuth } from '@clerk/clerk-expo'
import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { Colors } from '@/lib/theme'

WebBrowser.maybeCompleteAuthSession()

const SOCIAL_PROVIDERS = [
  { id: 'google', label: 'Google', icon: 'google' as const },
  { id: 'microsoft', label: 'Microsoft', icon: 'microsoft' as const },
] as const

type SocialProviderId = (typeof SOCIAL_PROVIDERS)[number]['id']

export function SocialAuthButtons() {
  const router = useRouter()
  const { startOAuthFlow: startGoogleOAuth } = useOAuth({ strategy: 'oauth_google' })
  const { startOAuthFlow: startMicrosoftOAuth } = useOAuth({ strategy: 'oauth_microsoft' })
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null)

  const startOAuth = async (providerId: SocialProviderId) => {
    setLoadingProvider(providerId)
    try {
      const startOAuthFlow = providerId === 'google' ? startGoogleOAuth : startMicrosoftOAuth
      const { createdSessionId, setActive } = await startOAuthFlow({
        redirectUrl: Linking.createURL('/(tabs)', { scheme: 'enkaji' }),
      })

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId })
        router.replace('/(tabs)')
      }
    } catch (error) {
      const message =
        (error as { errors?: Array<{ message?: string }>; message?: string }).errors?.[0]?.message ||
        (error as { message?: string }).message ||
        'Social sign-in failed. Please try again.'
      Alert.alert('Sign-In Failed', message)
    } finally {
      setLoadingProvider(null)
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
        <View style={styles.dividerLine} />
      </View>
      {SOCIAL_PROVIDERS.map((provider) => {
        const isLoading = loadingProvider === provider.id
        return (
          <TouchableOpacity
            key={provider.id}
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={() => startOAuth(provider.id)}
            disabled={loadingProvider !== null}
            accessibilityRole="button"
            accessibilityLabel={`Continue with ${provider.label}`}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <>
                <FontAwesome5
                  name={provider.icon}
                  size={18}
                  color={provider.id === 'google' ? '#4285F4' : '#00A4EF'}
                  brand
                />
                <Text style={styles.buttonText}>Continue with {provider.label}</Text>
              </>
            )}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 12,
    color: Colors.text.tertiary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.text.primary,
    fontSize: 15,
    fontWeight: '600',
  },
})
