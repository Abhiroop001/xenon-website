import 'dotenv/config';
import { Redis } from '@upstash/redis';

async function testDirect() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/["']/g, '').trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').replace(/["']/g, '').trim();

  console.log('Testing Upstash directly with:');
  console.log('URL:', url);
  console.log('Token length:', token.length);

  const redis = new Redis({ url, token });

  const setRes = await redis.set('xenon_live_check_key', 'UPSTASH_WORKING_SUCCESSFULLY', { ex: 300 });
  console.log('SET Response:', setRes);

  const getRes = await redis.get('xenon_live_check_key');
  console.log('GET Response:', getRes);

  const allKeys = await redis.keys('*');
  console.log('All Active Keys in Upstash:', allKeys);
}

testDirect().catch(console.error);
