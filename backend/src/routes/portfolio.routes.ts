import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../utils/prisma';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const portfolios = await prisma.portfolioItem.findMany({
      where: { userId: req.user!.id }
    });
    res.json(portfolios);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch portfolios' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { stockSymbol, shares, avgBuyPrice } = req.body;
  
  if (!stockSymbol || typeof stockSymbol !== 'string' || stockSymbol.trim().length === 0) {
    return res.status(400).json({ error: 'Stock symbol is required.' });
  }
  if (!shares || Number(shares) <= 0 || !Number.isFinite(Number(shares))) {
    return res.status(400).json({ error: 'Shares must be a positive number.' });
  }
  if (!avgBuyPrice || Number(avgBuyPrice) < 1) {
    return res.status(400).json({ error: 'Average buy price must be at least Rp 1.' });
  }
  
  try {
    const portfolio = await prisma.portfolioItem.create({
      data: {
        userId: req.user!.id,
        stockSymbol: stockSymbol.trim().toUpperCase(),
        shares: Number(shares),
        avgBuyPrice: Number(avgBuyPrice)
      }
    });
    res.status(201).json(portfolio);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add portfolio item' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { shares, avgBuyPrice } = req.body;
  try {
    const portfolio = await prisma.portfolioItem.updateMany({
      where: { id: Number(id), userId: req.user!.id },
      data: { shares, avgBuyPrice }
    });
    
    if (portfolio.count === 0) return res.status(404).json({ error: 'Not found' });
    
    res.json({ message: 'Portfolio updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update portfolio' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const portfolio = await prisma.portfolioItem.deleteMany({
      where: { id: Number(id), userId: req.user!.id }
    });
    
    if (portfolio.count === 0) return res.status(404).json({ error: 'Not found' });
    
    res.json({ message: 'Portfolio deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete portfolio' });
  }
});

export default router;
