import cron from 'node-cron';
import prisma from '../utils/prisma';
import YahooFinance from 'yahoo-finance2';
import { formatAbbreviatedNumber } from '../routes/stocks.routes';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

const STOCKS = ['BBCA', 'GOTO', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'BREN', 'AMMN'];

async function fetchAndCacheFundamentals(symbol: string) {
  try {
    const querySymbol = `${symbol}.JK`;
    const data = await yahooFinance.quoteSummary(querySymbol, {
      modules: ['defaultKeyStatistics', 'financialData', 'summaryDetail', 'assetProfile']
    });
    
    const fm: any = data.financialData || {};
    const ks: any = data.defaultKeyStatistics || {};
    const sd: any = data.summaryDetail || {};
    const ap: any = data.assetProfile || {};

    const fundamentals = {
      mcap: formatAbbreviatedNumber(sd.marketCap || 0),
      avgVol: formatAbbreviatedNumber(sd.averageVolume || 0),
      eps: fm.revenuePerShare ? fm.revenuePerShare.toFixed(1) : 'N/A',
      per: sd.trailingPE ? sd.trailingPE.toFixed(1) + 'x' : 'N/A',
      pbv: ks.priceToBook ? ks.priceToBook.toFixed(1) + 'x' : 'N/A',
      der: fm.debtToEquity ? (fm.debtToEquity / 100).toFixed(2) : 'N/A',
      roe: fm.returnOnEquity ? (fm.returnOnEquity * 100).toFixed(1) + '%' : 'N/A',
      roa: fm.returnOnAssets ? (fm.returnOnAssets * 100).toFixed(1) + '%' : 'N/A',
      sector: ap.sector || 'N/A',
      industry: ap.industry || 'N/A',
      description: ap.longBusinessSummary || 'Company description unavailable.'
    };

    await prisma.stockFundamentalCache.upsert({
      where: { symbol },
      update: { ...fundamentals, source: 'CRON_AUTO', lastUpdated: new Date() },
      create: { symbol, ...fundamentals, source: 'CRON_AUTO', lastUpdated: new Date() }
    });
    
    console.log(`[CRON] Fundamentals cached for ${symbol}`);
  } catch (error) {
    console.error(`[CRON ERROR] Failed fundamental fetch for ${symbol}`, error);
  }
}

async function fetchAndCacheHistory(symbol: string) {
  try {
    const querySymbol = `${symbol}.JK`;
    const period1 = new Date();
    period1.setMonth(period1.getMonth() - 6); // 6 months ago

    const historical = await yahooFinance.historical(querySymbol, {
      period1: period1,
      period2: new Date(),
      interval: '1mo' // monthly interval
    });

    // Clear old historical data for this symbol
    await prisma.stockData.deleteMany({ where: { symbol } });

    // Insert new data
    const ops = historical.map(record => {
      return prisma.stockData.create({
        data: {
          symbol,
          date: record.date,
          closePrice: record.close
        }
      });
    });

    await prisma.$transaction(ops);
    console.log(`[CRON] Historical data (6mo) cached for ${symbol}`);
  } catch (error) {
    console.error(`[CRON ERROR] Failed historical fetch for ${symbol}`, error);
  }
}

export const startCronJobs = () => {
  console.log('[SYSTEM] Initializing background HA Cron Jobs...');
  
  // Run immediately on boot to prepopulate DB before traffic hits
  setTimeout(executeAll, 2000);

  // Then run every 10 minutes
  cron.schedule('*/10 * * * *', async () => {
    console.log('[CRON EXECUTION] Running cyclical data sync...');
    await executeAll();
  });
};

async function executeAll() {
  let dbStocks: string[] = [];
  try {
    const portfolioItems = await prisma.portfolioItem.findMany({ select: { stockSymbol: true } });
    dbStocks = portfolioItems.map(p => p.stockSymbol);
  } catch (err) {
    console.error('[CRON] Failed to fetch portfolio symbols', err);
  }
  
  const allStocks = Array.from(new Set([...STOCKS, ...dbStocks]));

  for (const stock of allStocks) {
    await fetchAndCacheFundamentals(stock);
    // Add small delay to respect Yahoo Finance rate limits
    await new Promise(r => setTimeout(r, 1000));
    await fetchAndCacheHistory(stock);
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log('[CRON EXECUTION] Full synchronization cycle complete.');
}
