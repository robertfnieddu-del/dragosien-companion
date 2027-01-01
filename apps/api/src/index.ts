import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const port = Number(process.env.API_PORT ?? 4000);
app.use(cors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'dragosien-companion-api', version: '0.1.0' });
});

app.get('/api/v1', (_req, res) => {
  res.json({ name: 'Dragosien Companion API', mode: 'private-scaffold', dataSource: 'manual-entry' });
});

app.listen(port, () => {
  console.log(`Dragosien Companion API listening on http://localhost:${port}`);
});
