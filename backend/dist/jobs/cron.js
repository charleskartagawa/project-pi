"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startCronJobs = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const yahoo_finance2_1 = __importDefault(require("yahoo-finance2"));
const stocks_routes_1 = require("../routes/stocks.routes");
const yahooFinance = new yahoo_finance2_1.default({ suppressNotices: ['yahooSurvey'] });
const STOCKS = ['BBCA', 'GOTO', 'BMRI', 'BBNI', 'TLKM', 'ASII', 'BREN', 'AMMN'];
function fetchAndCacheFundamentals(symbol) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const querySymbol = `${symbol}.JK`;
            const data = yield yahooFinance.quoteSummary(querySymbol, {
                modules: ['defaultKeyStatistics', 'financialData', 'summaryDetail', 'assetProfile']
            });
            const fm = data.financialData || {};
            const ks = data.defaultKeyStatistics || {};
            const sd = data.summaryDetail || {};
            const ap = data.assetProfile || {};
            const fundamentals = {
                mcap: (0, stocks_routes_1.formatAbbreviatedNumber)(sd.marketCap || 0),
                avgVol: (0, stocks_routes_1.formatAbbreviatedNumber)(sd.averageVolume || 0),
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
            yield prisma_1.default.stockFundamentalCache.upsert({
                where: { symbol },
                update: Object.assign(Object.assign({}, fundamentals), { source: 'CRON_AUTO', lastUpdated: new Date() }),
                create: Object.assign(Object.assign({ symbol }, fundamentals), { source: 'CRON_AUTO', lastUpdated: new Date() })
            });
            console.log(`[CRON] Fundamentals cached for ${symbol}`);
        }
        catch (error) {
            console.error(`[CRON ERROR] Failed fundamental fetch for ${symbol}`, error);
        }
    });
}
function fetchAndCacheHistory(symbol) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const querySymbol = `${symbol}.JK`;
            const period1 = new Date();
            period1.setMonth(period1.getMonth() - 6); // 6 months ago
            const historical = yield yahooFinance.historical(querySymbol, {
                period1: period1,
                period2: new Date(),
                interval: '1mo' // monthly interval
            });
            // Clear old historical data for this symbol
            yield prisma_1.default.stockData.deleteMany({ where: { symbol } });
            // Insert new data
            const ops = historical.map(record => {
                return prisma_1.default.stockData.create({
                    data: {
                        symbol,
                        date: record.date,
                        closePrice: record.close
                    }
                });
            });
            yield prisma_1.default.$transaction(ops);
            console.log(`[CRON] Historical data (6mo) cached for ${symbol}`);
        }
        catch (error) {
            console.error(`[CRON ERROR] Failed historical fetch for ${symbol}`, error);
        }
    });
}
const startCronJobs = () => {
    console.log('[SYSTEM] Initializing background HA Cron Jobs...');
    // Run immediately on boot to prepopulate DB before traffic hits
    setTimeout(executeAll, 2000);
    // Then run every 10 minutes
    node_cron_1.default.schedule('*/10 * * * *', () => __awaiter(void 0, void 0, void 0, function* () {
        console.log('[CRON EXECUTION] Running cyclical data sync...');
        yield executeAll();
    }));
};
exports.startCronJobs = startCronJobs;
function executeAll() {
    return __awaiter(this, void 0, void 0, function* () {
        let dbStocks = [];
        try {
            const portfolioItems = yield prisma_1.default.portfolioItem.findMany({ select: { stockSymbol: true } });
            dbStocks = portfolioItems.map(p => p.stockSymbol);
        }
        catch (err) {
            console.error('[CRON] Failed to fetch portfolio symbols', err);
        }
        const allStocks = Array.from(new Set([...STOCKS, ...dbStocks]));
        for (const stock of allStocks) {
            yield fetchAndCacheFundamentals(stock);
            // Add small delay to respect Yahoo Finance rate limits
            yield new Promise(r => setTimeout(r, 1000));
            yield fetchAndCacheHistory(stock);
            yield new Promise(r => setTimeout(r, 1000));
        }
        console.log('[CRON EXECUTION] Full synchronization cycle complete.');
    });
}
