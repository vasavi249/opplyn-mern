import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import followUpRoutes from './routes/followUpRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import preparationRoutes from './routes/preparationRoutes.js';
import insightsRoutes from './routes/insightsRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', service: 'Opplyn API' });
  });

  app.use('/api', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/followups', followUpRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/preparation', preparationRoutes);
  app.use('/api/insights', insightsRoutes);
  app.use('/api/activities', activityRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
