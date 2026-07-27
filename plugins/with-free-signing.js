const { withEntitlementsPlist } = require('@expo/config-plugins');

/**
 * Free Apple "Personal Team" accounts cannot use the Sign In with Apple or
 * Push Notifications entitlements, which blocks `expo run:ios` device builds
 * with a signing error. This plugin strips those two entitlements so the app
 * builds and runs on a physical iPhone with just a free Apple ID.
 *
 * Local (reminder) notifications still work without the push entitlement, and
 * guest / email / Google sign-in still work without Apple Sign-In.
 *
 * When you get a paid Apple Developer account (required to ship to the App
 * Store), set the env var EXPO_APPLE_PAID=1 before building to KEEP the
 * entitlements and re-enable Apple Sign-In + push notifications.
 */
module.exports = function withFreeSigning(config) {
  if (process.env.EXPO_APPLE_PAID === '1') return config;
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    delete cfg.modResults['com.apple.developer.applesignin'];
    return cfg;
  });
};
