import 'dotenv/config';

/**
 * Reads a URL from the environment and strips any trailing slash.
 * URLs live only in env (.env locally, Vercel project settings in production),
 * so a missing value is a configuration error rather than something to default.
 */
export function requireEnvUrl(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env locally or to the Vercel project's environment variables.`,
    );
  }
  return value.replace(/\/+$/, '');
}
