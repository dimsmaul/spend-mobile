import { requireOptionalNativeModule } from 'expo';

/**
 * What this running app can do. Worked out from the native code that is actually inside it, so
 * there is nothing to switch by hand: Expo Go and web turn these off, a build turns them on.
 */
export const features = {
  /** On-device text recognition, needed for both receipt scan modes. */
  receiptScan: requireOptionalNativeModule('RNMLKitTextRecognition') != null,
};
