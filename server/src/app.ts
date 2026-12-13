import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth';
import tripsRoutes from './routes/trips';
import aiRoutes, { isConfiguredKey } from './routes/ai';
import contactRoutes from './routes/contact';

export function createApp() {
  const app = express();

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((s) => s.trim()) : true,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/trips', tripsRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/contact', contactRoutes);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'manzil-backend',
      timestamp: new Date().toISOString(),
      aiConfigured: {
        groq: isConfiguredKey(process.env.GROQ_API_KEY),
        gemini: isConfiguredKey(process.env.GEMINI_API_KEY),
      },
    });
  });

  app.get('/', (_req: Request, res: Response) => {
    res.send('ManzilMaps backend is running');
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body' });
    }
    console.error('Unhandled server error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
