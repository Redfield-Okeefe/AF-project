// No connection or credentials are needed for transport-selection unit tests.
export function databaseTransport(env=process.env) {
  const cloud = env.DEPLOYMENT_MODE === 'cloud' || env.RENDER === 'true';
  const transport = env.DATABASE_TRANSPORT ?? (env.DEPLOYMENT_MODE === 'cloud' && env.RENDER !== 'true' ? 'websocket' : 'tcp');
  if (!['tcp','websocket'].includes(transport)) throw new Error('DATABASE_TRANSPORT harus tcp atau websocket.');
  return {cloud,transport};
}
export function validateWebSocketDatabase(url) {
  if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname.endsWith('.neon.tech') || url.pathname !== '/bnr_academy' ||
      url.username !== 'bnr_app' || !url.password ||
      !['require','verify-full'].includes(url.searchParams.get('sslmode')) ||
      (url.port && url.port !== '5432'))
    throw new Error('WebSocket memerlukan URL Neon bnr_academy, role bnr_app, port PostgreSQL default dan SSL.');
}
export function databasePoolOptions(raw,cloud,types) {
  return {connectionString:raw,max:cloud?5:10,connectionTimeoutMillis:cloud?20000:5000,idleTimeoutMillis:30000,types};
}
// Verify interactive transactions, parameters and bytea with no writes.
export async function verifyWebSocketTransaction(pool) {
  const client=await pool.connect();
  let failed=true;
  try {
    await client.query('BEGIN READ ONLY');
    const payload=Buffer.from([0,1,127,255]);
    const {rows}=await client.query('SELECT $1::integer AS probe, $2::bytea AS payload',[42,payload]);
    if(rows[0]?.probe!==42 || !Buffer.isBuffer(rows[0]?.payload) || !rows[0].payload.equals(payload))
      throw new Error('WebSocket gagal validasi transaksi atau tipe bytea.');
    await client.query('ROLLBACK');
    failed=false;
  } finally {
    // On error, discard the connection rather than reusing a possibly open transaction.
    client.release(failed);
  }
}
