import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './db.js';
import { seedDatabase } from './seed.js';

import authRoutes from './routes/auth.js';
import eventRoutes from './routes/events.js';
import bookingRoutes from './routes/bookings.js';
import userRoutes from './routes/users.js';

// If something crashes the process unexpectedly, log it loudly instead of
// dying silently — a silent crash is exactly what makes the frontend show
// "Could not reach the server" with no explanation of why.
process.on('uncaughtException', (err) => {
  console.error('\n[FATAL] Uncaught exception — the server is about to crash:');
  console.error(err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  console.error('\n[WARNING] Unhandled promise rejection:');
  console.error(reason);
});

const app = express();

// Base64 images can be sizeable, so allow a larger JSON body than Express's default 100kb.
app.use(express.json({ limit: '10mb' }));

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));

// Log every request that actually reaches the server. If you click "Save" and
// nothing shows up here, the request never arrived — that means it's a
// network/CORS/URL problem, not a code problem inside a route.
app.use((req, _res, next) => {
  console.log(`[request] ${req.method} ${req.originalUrl}`);
  next();
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/users', userRoutes);

// Fallback error handler so unexpected errors in a route don't crash the process.
app.use((err, _req, res, _next) => {
  console.error('[route error]', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    await seedDatabase();
    const server = app.listen(PORT, () => console.log(`[server] listening on http://localhost:${PORT}`));
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[FATAL] Port ${PORT} is already in use — another process (maybe an older run of this same server) is using it. Stop that process or change PORT in .env.`);
      } else {
        console.error('[FATAL] Server failed to start:', err.message);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();

