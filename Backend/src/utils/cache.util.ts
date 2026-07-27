import { redisClient } from '../config/redis.config.js';

type CacheKey = string;

// ─── Read ─────────────────────────────────────────────────────────────────────

export async function getCached<T>(key: CacheKey): Promise<T | null> {
  const raw = await redisClient.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// ─── Write ────────────────────────────────────────────────────────────────────

export async function setCache<T>(key: CacheKey, value: T, ttlSeconds: number): Promise<void> {
  await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export async function invalidateCache(...keys: CacheKey[]): Promise<void> {
  if (keys.length > 0) await redisClient.del(keys);
}

/**
 * Invalidates all keys matching a Redis glob pattern.
 * Use sparingly — KEYS is O(N) and blocks the server on large datasets.
 * For production at scale, consider using SCAN instead.
 */
export async function invalidateByPattern(pattern: string): Promise<void> {
  const keys = await redisClient.keys(pattern);
  if (keys.length > 0) await redisClient.del(keys);
}

export async function clearAllCache(): Promise<void> {
  if (typeof redisClient.flushAll === 'function') {
    await redisClient.flushAll();
  } else {
    await invalidateByPattern('*');
  }
}

// ─── Stale-While-Revalidate ───────────────────────────────────────────────────

/**
 * Returns cached value if available, otherwise calls fetcher, caches the result,
 * and returns it. This is the primary cache access pattern used across all routes.
 */
export async function getOrSet<T>(
  key: CacheKey,
  ttl: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = await getCached<T>(key);
  if (cached !== null) return cached;
  const fresh = await fetcher();
  await setCache(key, fresh, ttl);
  return fresh;
}
