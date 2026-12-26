/**
 * Validated runtime environment configuration.
 * Only EXPO_PUBLIC_* variables are bundled into client builds.
 * Never store private server secrets, signing keys, or database passwords here.
 */
export type AppEnvironment = 'development' | 'staging' | 'production';

function parseEnvironment(value?: string): AppEnvironment {
  if (value === 'production' || value === 'staging') {
    return value;
  }
  return 'development';
}

export const env = {
  appEnv: parseEnvironment(process.env.EXPO_PUBLIC_APP_ENV),
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || '',
  uploadEndpoint: process.env.EXPO_PUBLIC_UPLOAD_ENDPOINT?.trim() || '',
  enableErrorLogging:
    process.env.EXPO_PUBLIC_ENABLE_ERROR_LOGGING !== 'false',
  isProduction: process.env.EXPO_PUBLIC_APP_ENV === 'production',
} as const;
