import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './utils/prisma';
import YahooFinance from 'yahoo-finance2';
import { startCronJobs } from './jobs/cron';

const yahooFinance = new YahooFinance();

// Import Routes
import authRoutes from './routes/auth.routes';
import portfolioRoutes from './routes/portfolio.routes';
import sentimentRoutes from './routes/sentiment.routes';
import stocksRoutes from './routes/stocks.routes';
import newsRoutes from './routes/news.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/sentiment', sentimentRoutes);
app.use('/api/stocks', stocksRoutes);
app.use('/api/news', newsRoutes);

// Health Check
app.get('/api/health', async (req, res) => {
  const health: any = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {}
  };

  try {
    const t0 = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    health.services.database = `connected (${Date.now() - t0}ms)`;
  } catch (e) {
    health.status = 'degraded';
    health.services.database = 'disconnected';
  }

  try {
    const t0 = Date.now();
    await yahooFinance.quote('^IHSG'); // Ping Jakarta Composite Index
    health.services.yahoo_api = `active (${Date.now() - t0}ms)`;
  } catch (e) {
    health.status = 'degraded';
    health.services.yahoo_api = 'unreachable';
  }

  res.json(health);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startCronJobs();
});
