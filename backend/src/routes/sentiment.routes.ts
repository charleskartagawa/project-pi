import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import Parser from 'rss-parser';
import fs from 'fs';
import path from 'path';

const parser = new Parser();
const router = Router();

router.use(authenticateToken);

const NLP_SERVICE_URL = process.env.NLP_SERVICE_URL || 'http://127.0.0.1:8000';
const SOCIAL_DATA_PATH = path.join(__dirname, '../data/social_reference.json');

router.get('/analysis/:stockSymbol', async (req: AuthRequest, res: Response) => {
  const { stockSymbol } = req.params;
  const symbol = stockSymbol.toUpperCase();

  try {
    // 1. Fetch News (Formal) from Google News RSS
    const rssUrl = `https://news.google.com/rss/search?q=saham+${symbol}+when:7d&hl=id&gl=ID&ceid=ID:id`;
    const feed = await parser.parseURL(rssUrl);
    let items = feed.items || [];
    items.sort((a: any, b: any) => new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime());
    const newsHeadlines = items.slice(0, 5).map((item: any) => item.title);

    if (newsHeadlines.length === 0) {
       newsHeadlines.push(`Emiten ${symbol} bergerak wajar mengikuti dinamika pasar modal Indonesia.`);
    }

    // 2. Fetch Annotated Social Data (Retail Psychology)
    let socialPosts: string[] = [];
    try {
      if (fs.existsSync(SOCIAL_DATA_PATH)) {
        const fileContent = fs.readFileSync(SOCIAL_DATA_PATH, 'utf-8');
        const socialData = JSON.parse(fileContent);
        socialPosts = socialData[symbol] || [];
      }
    } catch (e) {
      console.warn("Social reference data could not be loaded", e);
    }

    const payload = {
        stock_symbol: symbol,
        news_headlines: newsHeadlines,
        social_posts: socialPosts
    };

    const response = await fetch(`${NLP_SERVICE_URL}/analysis/dynamic`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error('NLP service error');
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch sentiment analysis' });
  }
});

router.get('/metrics', async (req: AuthRequest, res: Response) => {
  try {
    const response = await fetch(`${NLP_SERVICE_URL}/metrics`);
    if (!response.ok) {
      throw new Error('NLP service error');
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

export default router;

