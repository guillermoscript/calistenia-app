import { Redirect } from 'expo-router'
import { pb } from '@calistenia/core/lib/pocketbase'
import { isOnboardingDone } from '@calistenia/core/lib/onboarding-state'

export default function Index() {
  if (!pb.authStore.isValid) return <Redirect href="/login" />
  const record = pb.authStore.record ?? pb.authStore.model
  const userId = record?.id
  if (!userId || !isOnboardingDone(userId, { onboarding_done: Boolean(record?.onboarding_done) })) {
    return <Redirect href="/onboarding" />
  }
  return <Redirect href="/(tabs)" />
}
