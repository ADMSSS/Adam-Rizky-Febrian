import { createLocalStorageProvider } from './local-driver';
import type { StorageProvider } from './types';

export * from './types';
export { StorageValidationError } from './local-driver';

/**
 * Modular storage factory.
 * - Default (`STORAGE_DRIVER=local`): Two-step signed local upload into ./data/uploads/.
 * - Cloud (`STORAGE_DRIVER=s3` or `supabase`): Wire presigned PUT URLs here without
 *   changing any Admin UI component or upload API contract.
 */
export function getStorageProvider(): StorageProvider {
  const driver = (process.env.STORAGE_DRIVER ?? 'local').trim().toLowerCase();
  if (driver === 'local') {
    return createLocalStorageProvider();
  }
  throw new Error(
    `STORAGE_DRIVER="${driver}" is not configured yet. Configure credentials or switch STORAGE_DRIVER="local".`
  );
}
