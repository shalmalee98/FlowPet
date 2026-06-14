/**
 * Stripe integration — scaffolded for future premium features.
 * All features are free in MVP. Enable when launching premium tiers.
 */

export const STRIPE_ENABLED = false;

export const PREMIUM_FEATURES = {
  unlimitedGoals: false,
  bodyDoubling: false,
  accountabilityPods: false,
  aiInsights: false,
  healthIntegrations: false,
  commitmentContracts: false,
} as const;

export function isPremiumFeatureEnabled(
  feature: keyof typeof PREMIUM_FEATURES
): boolean {
  return STRIPE_ENABLED && PREMIUM_FEATURES[feature];
}
