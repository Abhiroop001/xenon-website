import { Redis as UpstashRedis } from '@upstash/redis';
import { createClient } from 'redis';

const mockStore = new Map<string, string>();

const mockRedisClient = {
  connect: async () => { console.log('[Redis] Connected (using in-memory fallback cache)'); },
  get: async (key: string) => mockStore.get(key) || null,
  set: async (key: string, value: string) => { mockStore.set(key, value); return 'OK'; },
  setEx: async (key: string, seconds: number, value: string) => { mockStore.set(key, value); return 'OK'; },
  del: async (keys: string | string[]) => {
    const keysArray = Array.isArray(keys) ? keys : [keys];
    keysArray.forEach(k => mockStore.delete(k));
    return keysArray.length;
  },
  keys: async (pattern: string) => Array.from(mockStore.keys()).filter(k => k.includes(pattern.replace('*', ''))),
  flushAll: async () => { mockStore.clear(); return 'OK'; },
  quit: async () => {},
  on: () => {},
};

let client: any = mockRedisClient;

const upstashUrl = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/["']/g, '').trim();
const upstashToken = (process.env.UPSTASH_REDIS_REST_TOKEN || '').replace(/["']/g, '').trim();
const redisUrl = (process.env.REDIS_URL || '').replace(/["']/g, '').trim();

if (upstashUrl && upstashToken) {
  try {
    const upstash = new UpstashRedis({
      url: upstashUrl,
      token: upstashToken,
    });
    console.log('[Redis] Initialized Upstash HTTP REST Client');

    client = {
      connect: async () => {},
      get: async (key: string) => {
        const val = await upstash.get(key);
        if (val === null || val === undefined) return null;
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      },
      set: async (key: string, value: string) => {
        await upstash.set(key, value);
        return 'OK';
      },
      setEx: async (key: string, seconds: number, value: string) => {
        await upstash.set(key, value, { ex: seconds });
        return 'OK';
      },
      del: async (keys: string | string[]) => {
        const keysArray = Array.isArray(keys) ? keys : [keys];
        if (keysArray.length === 0) return 0;
        return await upstash.del(...keysArray);
      },
      keys: async (pattern: string) => {
        return await upstash.keys(pattern);
      },
      flushAll: async () => {
        await upstash.flushdb();
        return 'OK';
      },
      quit: async () => {},
      on: () => {},
    };
  } catch (err: any) {
    console.warn('[Redis] Failed to initialize Upstash REST client:', err.message);
  }
} else if (redisUrl && (redisUrl.startsWith('redis://') || redisUrl.startsWith('rediss://'))) {
  try {
    const realClient = createClient({ url: redisUrl });
    realClient.on('error', (err) => console.warn('[Redis Warning]', err.message));
    realClient.on('connect', () => console.log('[Redis] Connected to Cloud Redis Instance'));
    client = realClient;
  } catch (err: any) {
    console.warn('[Redis] Failed to initialize cloud Redis client:', err.message);
  }
}

export const redisClient = client;

// ─── Cache Key Factories ──────────────────────────────────────────────────────

export const CacheKeys = {
  // Programs
  ACTIVE_PROGRAMS:      'programs:active',
  PROGRAM_DETAIL:       (id: string) => `program:${id}`,

  // Events
  ACTIVE_EVENTS:        'events:active',
  EVENTS_BY_PROGRAM:    (programId: string) => `events:program:${programId}`,
  EVENT_DETAIL:         (id: string) => `event:${id}`,

  // User
  USER_PROFILE:         (userId: string) => `user:profile:${userId}`,
  USER_DASHBOARD:       (userId: string) => `user:dashboard:${userId}`,

  // Judge
  JUDGE_SUBMISSIONS:    (judgeId: string, eventId: string) =>
    `judge:${judgeId}:submissions:${eventId}`,
  JUDGE_GRADING_ATTRS:  (eventId: string) => `event:${eventId}:grading_attrs`,

  // Admin / Analytics
  ANALYTICS_OVERVIEW:   'admin:analytics:overview',
  EVENT_ANALYTICS:      (eventId: string) => `admin:analytics:event:${eventId}`,
  LEADERBOARD:          (eventId: string) => `event:${eventId}:leaderboard`,
} as const;

// ─── TTL Constants (seconds) ──────────────────────────────────────────────────

export const CacheTTL = {
  ACTIVE_PROGRAMS:     10 * 60,   // 10 minutes
  PROGRAM_DETAIL:      10 * 60,
  ACTIVE_EVENTS:        5 * 60,   // 5 minutes
  EVENTS_BY_PROGRAM:    5 * 60,
  EVENT_DETAIL:         5 * 60,
  USER_PROFILE:         3 * 60,   // 3 minutes
  USER_DASHBOARD:       3 * 60,
  JUDGE_SUBMISSIONS:    2 * 60,   // 2 minutes — near-real-time
  JUDGE_GRADING_ATTRS: 15 * 60,   // 15 minutes — rarely changes
  ANALYTICS_OVERVIEW:   2 * 60,
  EVENT_ANALYTICS:      2 * 60,
  LEADERBOARD:          1 * 60,   // 1 minute — live leaderboard
} as const;
