const fs = require('fs');
const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key } = process.env;
if (!url || !key) throw new Error('Isi SUPABASE_URL dan SUPABASE_ANON_KEY');
if (key.startsWith('sb_secret_') || (key.split('.')[1] && Buffer.from(key.split('.')[1], 'base64').toString().includes('service_role')))
  throw new Error('Itu kunci rahasia! Pakai anon/publishable key.');
const vapid = process.env.VAPID_PUBLIC_KEY || '';
if (vapid && vapid.length !== 87) throw new Error('VAPID_PUBLIC_KEY salah. Jangan isi private key!');
fs.mkdirSync('dist', { recursive: true });
for (const f of ['index.html', 'style.css', 'script.js', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']) fs.copyFileSync(f, 'dist/' + f);
fs.copyFileSync(require.resolve('lucide/dist/umd/lucide.min.js'), 'dist/lucide.js');
fs.copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js', 'dist/supabase.js');
fs.writeFileSync('dist/config.js', `const ENV = ${JSON.stringify({ url, key, vapid })};\n`);
