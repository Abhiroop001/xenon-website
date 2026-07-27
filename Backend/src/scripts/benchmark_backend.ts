import axios from 'axios';

const PROD_BASE_URL = 'https://xenon-backend-vcui.onrender.com';
const API_BASE_URL = `${PROD_BASE_URL}/api/v1`;

interface BenchmarkResult {
  endpoint: string;
  attempt1: number;
  attempt2: number;
  attempt3: number;
  avgTime: number;
  cachedSpeedup: string;
}

async function measureEndpoint(url: string, name: string): Promise<BenchmarkResult> {
  // First Call (Warmup / Cache Miss)
  const t0 = performance.now();
  await axios.get(url).catch(() => {});
  const attempt1 = Number((performance.now() - t0).toFixed(1));

  // Second Call (Cache Hit)
  const t1 = performance.now();
  await axios.get(url).catch(() => {});
  const attempt2 = Number((performance.now() - t1).toFixed(1));

  // Third Call (Cache Hit)
  const t2 = performance.now();
  await axios.get(url).catch(() => {});
  const attempt3 = Number((performance.now() - t2).toFixed(1));

  const avgTime = Number(((attempt2 + attempt3) / 2).toFixed(1));
  const cachedSpeedup = attempt1 > 0 ? `${(attempt1 / avgTime).toFixed(1)}x` : '1.0x';

  return {
    endpoint: name,
    attempt1,
    attempt2,
    attempt3,
    avgTime,
    cachedSpeedup,
  };
}

async function runBenchmark() {
  console.log('\n======================================================');
  console.log('⚡ XENON BACKEND SPEED & LATENCY BENCHMARK');
  console.log(`🌐 Target Server: ${PROD_BASE_URL}`);
  console.log('======================================================\n');

  try {
    const healthRes = await measureEndpoint(`${PROD_BASE_URL}/health`, 'GET /health (Server Ping)');
    console.log(`✅ ${healthRes.endpoint}`);
    console.log(`   - Cold Request: ${healthRes.attempt1}ms | Warm Request: ${healthRes.avgTime}ms\n`);

    const eventsRes = await measureEndpoint(`${API_BASE_URL}/events`, 'GET /api/v1/events (Active Events Catalog)');
    console.log(`✅ ${eventsRes.endpoint}`);
    console.log(`   - Uncached/Initial: ${eventsRes.attempt1}ms | Cached (Redis): ${eventsRes.avgTime}ms (${eventsRes.cachedSpeedup} speedup)\n`);

    const programsRes = await measureEndpoint(`${API_BASE_URL}/programs`, 'GET /api/v1/programs (Programs Catalog)');
    console.log(`✅ ${programsRes.endpoint}`);
    console.log(`   - Uncached/Initial: ${programsRes.attempt1}ms | Cached (Redis): ${programsRes.avgTime}ms (${programsRes.cachedSpeedup} speedup)\n`);

    console.log('======================================================');
    console.log('📊 BENCHMARK SUMMARY TABLE');
    console.log('======================================================');
    console.table([healthRes, eventsRes, programsRes]);

  } catch (error: any) {
    console.error('Benchmark Error:', error.message || error);
  }
}

runBenchmark();
