import 'dotenv/config';
import { redisClient } from '../config/redis.config.js';
import { setCache, getCached, getOrSet, invalidateCache } from '../utils/cache.util.js';

async function runRedisTest() {
  console.log('\n======================================================');
  console.log('🔴 XENON REDIS INTEGRATION & PERFORMANCE TEST');
  console.log('======================================================\n');

  console.log(`[Config] Upstash REST URL: ${process.env.UPSTASH_REDIS_REST_URL ? 'PRESENT (' + process.env.UPSTASH_REDIS_REST_URL + ')' : 'MISSING'}`);
  console.log(`[Config] Upstash REST Token: ${process.env.UPSTASH_REDIS_REST_TOKEN ? 'PRESENT' : 'MISSING'}\n`);

  const testKey = 'xenon:redis_verification_test';
  const testPayload = {
    status: 'ONLINE',
    system: 'Xenon Platform Caching Engine',
    timestamp: new Date().toISOString(),
    message: 'Upstash Redis Cloud Caching is 100% Active!',
  };

  try {
    // 1. Test WRITE
    const startWrite = performance.now();
    await setCache(testKey, testPayload, 120);
    const writeTime = (performance.now() - startWrite).toFixed(2);
    console.log(`✅ [1/4] WRITE TEST PASSED in ${writeTime}ms`);
    console.log(`        Key '${testKey}' stored with 120s TTL.\n`);

    // 2. Test READ
    const startRead = performance.now();
    const retrieved = await getCached<typeof testPayload>(testKey);
    const readTime = (performance.now() - startRead).toFixed(2);

    if (!retrieved || retrieved.status !== 'ONLINE') {
      throw new Error('Data read from Redis did not match stored payload.');
    }

    console.log(`✅ [2/4] READ TEST PASSED in ${readTime}ms`);
    console.log(`        Payload retrieved: "${retrieved.message}"\n`);

    // 3. Test Cache Hit vs Miss Latency (getOrSet)
    console.log(`⚙️  [3/4] TESTING CACHE-SIDE PERFORMANCE (getOrSet)...`);
    
    // Simulate database query function
    const simulateDbQuery = async () => {
      await new Promise((resolve) => setTimeout(resolve, 250)); // 250ms simulated DB latency
      return { data: 'Simulated Heavy DB Result', queriedAt: new Date().toISOString() };
    };

    const cacheKeyPattern = 'xenon:test_db_query';
    await invalidateCache(cacheKeyPattern);

    // First call: Cache Miss (Simulated DB Query execution)
    const t0 = performance.now();
    await getOrSet(cacheKeyPattern, 60, simulateDbQuery);
    const missTime = (performance.now() - t0).toFixed(2);
    console.log(`        └─ Cache Miss (First Fetch from DB): ${missTime}ms`);

    // Second call: Cache Hit (Instant Redis Retrieval)
    const t1 = performance.now();
    const hitData = await getOrSet(cacheKeyPattern, 60, simulateDbQuery);
    const hitTime = (performance.now() - t1).toFixed(2);
    console.log(`        └─ Cache Hit  (Subsequent Fetch from Redis): ${hitTime}ms`);
    
    const speedup = (Number(missTime) / Number(hitTime)).toFixed(1);
    console.log(`        ⚡ Cache Speedup Factor: ${speedup}x Faster!\n`);

    // 4. Test Invalidation & Cleanup
    await invalidateCache(testKey, cacheKeyPattern);
    const postDelete = await getCached(testKey);
    if (postDelete !== null) {
      throw new Error('Key deletion failed.');
    }
    console.log(`✅ [4/4] INVALIDATION & CLEANUP PASSED`);

    console.log('\n======================================================');
    console.log('🎉 SUCCESS: Upstash Redis is 100% Operational & Verified!');
    console.log('======================================================\n');
  } catch (error: any) {
    console.error('\n❌ REDIS TEST FAILED:', error.message || error);
    process.exit(1);
  }
}

runRedisTest();
