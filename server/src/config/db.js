import dns from 'node:dns';
import mongoose from 'mongoose';

/**
 * Resolve a mongodb+srv:// URI via DNS-over-HTTPS when local UDP DNS blocks SRV queries.
 */
async function resolveSrvViaDoh(srvUri) {
  const parsed = new URL(srvUri);
  const host = parsed.hostname;

  const [srvRes, txtRes] = await Promise.all([
    fetch(`https://dns.google/resolve?name=_mongodb._tcp.${encodeURIComponent(host)}&type=SRV`),
    fetch(`https://dns.google/resolve?name=${encodeURIComponent(host)}&type=TXT`),
  ]);

  if (!srvRes.ok) {
    throw new Error(`DoH SRV lookup failed with HTTP ${srvRes.status}`);
  }

  const srvJson = await srvRes.json();
  const srvAnswers = (srvJson.Answer || []).filter((a) => a.type === 33 && a.data);
  if (!srvAnswers.length) {
    throw new Error(`No SRV records found for _mongodb._tcp.${host}`);
  }

  const hosts = srvAnswers.map((a) => {
    const parts = a.data.trim().split(/\s+/);
    const port = parts[2] || '27017';
    const target = (parts[3] || '').replace(/\.$/, '');
    return `${target}:${port}`;
  });

  const params = new URLSearchParams();
  if (txtRes.ok) {
    const txtJson = await txtRes.json();
    const txtAnswers = (txtJson.Answer || []).filter((a) => a.type === 16 && a.data);
    for (const ans of txtAnswers) {
      const cleaned = ans.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '');
      const txtParams = new URLSearchParams(cleaned);
      for (const [k, v] of txtParams.entries()) {
        params.set(k, v);
      }
    }
  }

  if (!params.has('tls') && !params.has('ssl')) {
    params.set('tls', 'true');
  }
  for (const [k, v] of parsed.searchParams.entries()) {
    params.set(k, v);
  }

  const auth =
    parsed.username || parsed.password
      ? `${parsed.username}:${parsed.password}@`
      : '';
  const dbPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/';
  return `mongodb://${auth}${hosts.join(',')}${dbPath}?${params.toString()}`;
}

/**
 * Connect to MongoDB using the configured URI.
 * Falls back to public DNS / DNS-over-HTTPS if local DNS blocks SRV lookups.
 */
export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/opplyn';
  mongoose.set('strictQuery', true);

  try {
    return await mongoose.connect(mongoUri);
  } catch (err) {
    const isSrvFailure =
      mongoUri.startsWith('mongodb+srv://') &&
      (err?.syscall === 'querySrv' || String(err?.message || '').includes('querySrv'));

    if (!isSrvFailure) throw err;

    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      return await mongoose.connect(mongoUri);
    } catch {
      const directUri = await resolveSrvViaDoh(mongoUri);
      return await mongoose.connect(directUri);
    }
  }
}
