import PostHog from 'posthog-react-native';

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY ?? '';
const host = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

export const posthog = apiKey && !apiKey.includes('your_key')
  ? new PostHog(apiKey, { host })
  : null;

export function trackEvent(event: string, properties?: Record<string, string | number | boolean>) {
  posthog?.capture(event, properties);
}

export function identifyUser(userId: string, traits?: Record<string, string | number | boolean>) {
  posthog?.identify(userId, traits);
}

export function resetAnalytics() {
  posthog?.reset();
}
