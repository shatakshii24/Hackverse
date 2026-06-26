/**
 * Server-side in-memory cache for API route handlers.
 *
 * Usage:
 *   import { getCache, setCache } from "@/lib/apiCache";
 *   const cached = getCache<MyType>("my-key");
 *   if (cached) return cached;
 *   const data = await fetchSomething();
 *   setCache("my-key", data, 3600); // TTL in seconds
 *   return data;
 *
 * NOTE: This cache lives in Node.js module scope — it persists across
 * requests within the same server process but resets on deploy/restart.
 * For production, swap this Map for Redis or Next.js unstable_cache().
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number; // Unix ms
}

// Module-level store — survives across requests
const store = new Map<string, CacheEntry<unknown>>();

/**
 * Returns cached data if it exists and has not expired, otherwise null.
 */
export function getCache<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data as T;
}

/**
 * Stores data in the cache with a TTL (seconds).
 */
export function setCache<T>(key: string, data: T, ttlSeconds: number): void {
  store.set(key, {
    data,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Removes a specific key from the cache.
 */
export function clearCache(key: string): void {
  store.delete(key);
}
