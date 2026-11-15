import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as StoreReview from 'expo-store-review'

const COUNT_KEY = 'review.positiveCount'
const DONE_KEY = 'review.requested'
const MIN_POSITIVE_ACTIONS = 3

/**
 * Call right after a "good moment" succeeds (payment approved, proof uploaded,
 * group completed). After MIN_POSITIVE_ACTIONS such moments, asks for the native
 * in-app review sheet exactly once. The OS applies its own display limits.
 */
export async function recordPositiveAction(): Promise<void> {
  if (Platform.OS === 'web') return
  try {
    if ((await AsyncStorage.getItem(DONE_KEY)) === '1') return

    const count = Number((await AsyncStorage.getItem(COUNT_KEY)) ?? '0') + 1
    await AsyncStorage.setItem(COUNT_KEY, String(count))
    if (count < MIN_POSITIVE_ACTIONS) return

    if (!(await StoreReview.isAvailableAsync())) return
    await AsyncStorage.setItem(DONE_KEY, '1')
    // Let the success UI settle before the sheet appears.
    setTimeout(() => {
      StoreReview.requestReview().catch(() => {})
    }, 1200)
  } catch {
    // Never let review logic break the main flow.
  }
}
