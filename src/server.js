import express from 'express';
import path from 'node:path';
import mongoose from 'mongoose';

import 'dotenv/config';
import { connectDB } from './config/database.js';
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.js';
import profileRouter from './routes/profile.js';
import requestRouter from './routes/request.js';
import userRouter from './routes/user.js';
import cors from 'cors';
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
if (process.env.DISABLE_EMAIL === 'false' && process.env.SES_FROM) await import('./utils/cronJob.js');
import { createServer } from 'http';
import intializeSocket from './utils/socket.js';
import chatRouter from './routes/chat.js';

const app = express();
const server = createServer(app);

const web = process.env.SERVE_WEB === 'true';
const prefix = web ? '/api' : '';
app.get(prefix + '/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
    credentials: true, // allow cookies/auth headers
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use(prefix || '/', authRouter, profileRouter, requestRouter, userRouter, chatRouter);

if (web) {
  const dist = path.resolve(process.env.WEB_DIST || 'web/dist');
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Unknown endpoint' }));
  app.use(express.static(dist));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (_req, res) => res.send('DevConnect Backend is running!'));
}

app.use((error, _req, res, _next) => {
  if (res.headersSent) return _next(error);
  res
    .status(error.status === 400 ? 400 : 500)
    .json({ message: 'Could not complete this request. Please try again.' });
});
app.set('io', intializeSocket(server, prefix));

connectDB()
  .then(() => {
    console.log('Database Connected Successfully!!');
    const port = Number(process.env.PORT || 7777);
    server.listen(port, process.env.HOST || '0.0.0.0', () => {
      console.log(`Server is running on port ${port}`);
    });
  })
  .catch(() => {
    console.error('Unable to connect to the database.');
    process.exitCode = 1;
  });
