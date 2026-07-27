import dns from 'node:dns';

if (process.env['NODE_ENV'] !== 'production') {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
  console.log('[DNS] Public DNS resolvers active (1.1.1.1, 8.8.8.8) to bypass SRV restrictions.');
}
