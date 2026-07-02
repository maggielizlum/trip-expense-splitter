import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import pool, { pingDatabase } from './db.js';
import authRoutes from './routes/auth.js';
import tripRoutes from './routes/trips.js';
import userRoutes from './routes/users.js';
import exchangeRoutes from './routes/exchange.js';

const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pingDatabase();
    res.json({
      status: 'ok',
      message: 'Trip Splitter API is running',
      database: 'connected',
    });
  } catch (error) {
    console.error('Health check failed:', error.message);
    res.status(503).json({
      status: 'error',
      message: 'Trip Splitter API is running but database is unavailable',
      database: 'disconnected',
    });
  }
});

app.get('/api/health/tables', async (_req, res) => {
  try {
    const [rows] = await pool.query('SHOW TABLES');
    res.json({ tables: rows.map((row) => Object.values(row)[0]) });
  } catch (error) {
    console.error('Table check failed:', error.message);
    res.status(503).json({ error: 'Could not list database tables' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/exchange', exchangeRoutes);

app.listen(port, () => {
  console.log(`Trip Splitter API listening on http://localhost:${port}`);
});
