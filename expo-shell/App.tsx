import { StatusBar } from 'expo-status-bar'
import { SafeAreaView, StyleSheet, Text, View } from 'react-native'
import { WebView } from 'react-native-webview'

const webUrl = process.env.EXPO_PUBLIC_WEB_URL
const isConfigured =
  typeof webUrl === 'string' &&
  webUrl.length > 0 &&
  !webUrl.includes('your-web-app.example.com')

export default function App() {
  if (!isConfigured) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.centered}>
          <Text style={styles.title}>Expo Shell</Text>
          <Text style={styles.body}>
            Define EXPO_PUBLIC_WEB_URL con la URL pública de la app web o con tu IP local para pruebas.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <WebView
        source={{ uri: webUrl }}
        style={styles.webview}
        originWhitelist={['*']}
        setBuiltInZoomControls={false}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#091017',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    marginBottom: 12,
    color: '#f4f7fb',
    fontSize: 28,
    fontWeight: '700',
  },
  body: {
    color: '#9eb0c2',
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  webview: {
    flex: 1,
    backgroundColor: '#091017',
  },
})
