import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { openDb } from './db';
import { createApp } from './app';

// Geliştirmede --port 3001 verilir (Vite proxy bu porta gider); üretimde barındırma servisinin PORT değişkeni kullanılır
const argPort = process.argv.indexOf('--port');
const PORT = Number(argPort > -1 ? process.argv[argPort + 1] : process.env.PORT ?? 3001);
const db = openDb();
const app = createApp(db);

// Üretimde (npm run build sonrası) ön yüzü de aynı sunucudan ver
const dist = path.resolve('dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`RoomMate API http://localhost:${PORT} adresinde çalışıyor`);
});
