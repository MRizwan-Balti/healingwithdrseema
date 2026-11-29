import { env, isProd } from './env.js';

// ── Supported providers ───────────────────────────────────────────────────────
const SUPPORTED_PROVIDERS = ['mock', 'jazzcash', 'easypaisa', 'stripe'];

const provider = SUPPORTED_PROVIDERS.includes(env.paymentProvider)
  ? env.paymentProvider
  : 'mock';

if (!SUPPORTED_PROVIDERS.includes(env.paymentProvider)) {
  console.warn(
    `[payment] Unknown PAYMENT_PROVIDER="${env.paymentProvider}". ` +
    `Falling back to "mock". Valid options: ${SUPPORTED_PROVIDERS.join(', ')}.`
  );
}

// ── Provider-specific credential bundles ─────────────────────────────────────

const jazzcash = {
  merchantId:    env.jazzcashMerchantId,
  password:      env.jazzcashPassword,
  integritySalt: env.jazzcashIntegritySalt,
  // Endpoint URLs — swap to production when ready
  checkoutUrl: isProd
    ? 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/'
    : 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/',
};

const easypaisa = {
  storeId: env.easypaisaStoreId,
  hashKey: env.easypaisaHashKey,
  // Endpoint URLs — swap to production when ready
  checkoutUrl: isProd
    ? 'https://easypaisa.com.pk/easypay/Index.jsf'
    : 'https://easypaisa.com.pk/easypay/Index.jsf', // Easypaisa has a single endpoint; sandbox is environment-flag-based
};

const stripe = {
  secretKey: env.stripeSecretKey,
  // Webhook signing secret is read at route-handler level to keep this config lean
};

// ── Exported config ───────────────────────────────────────────────────────────

/**
 * paymentConfig — single source of truth for payment settings consumed by
 * paymentService.js and payment routes.
 *
 * paymentConfig.provider   — active provider string
 * paymentConfig.isMock     — true when running with the mock adapter
 * paymentConfig.credentials — provider-specific credential object
 */
export const paymentConfig = {
  provider,
  isMock: provider === 'mock',

  /**
   * Returns the credential bundle for the currently active provider.
   * Credentials for inactive providers are never exposed.
   */
  get credentials() {
    switch (this.provider) {
      case 'jazzcash':  return jazzcash;
      case 'easypaisa': return easypaisa;
      case 'stripe':    return stripe;
      default:          return {};
    }
  },

  /** Human-readable label for logging / health endpoint. */
  get label() {
    if (this.isMock) return 'MOCK (test only — do not use in production)';
    return this.provider.charAt(0).toUpperCase() + this.provider.slice(1);
  },
};
