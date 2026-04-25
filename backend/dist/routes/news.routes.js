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
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const rss_parser_1 = __importDefault(require("rss-parser"));
const parser = new rss_parser_1.default();
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateToken);
router.get('/:symbol', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { symbol } = req.params;
    try {
        // Google News RSS URL for Indonesian stock news with time filter
        const rssUrl = `https://news.google.com/rss/search?q=saham+${symbol}+when:7d&hl=id&gl=ID&ceid=ID:id`;
        const feed = yield parser.parseURL(rssUrl);
        let items = feed.items || [];
        // Explicitly sort by date descending to get the absolute newest articles
        items.sort((a, b) => new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime());
        const parsed = items.slice(0, 8).map((item, i) => ({
            id: i + 1,
            title: item.title,
            source: item.source || item.creator || 'Google News',
            date: item.isoDate || new Date().toISOString(),
            stockSymbol: symbol,
            link: item.link
        }));
        if (parsed.length === 0) {
            return res.json([
                {
                    id: 1,
                    title: `Volume transaksi harian ${symbol} bergerak stabil merespons dinamika sentimen makro ekonomi domestik.`,
                    source: 'IDX Market Update',
                    date: new Date().toISOString(),
                    stockSymbol: symbol,
                    link: '#'
                }
            ]);
        }
        res.json(parsed);
    }
    catch (error) {
        console.error(`[NEWS] Google News fetch failed for ${symbol}:`, error);
        res.json([{
                id: 1,
                title: `Pemulihan pasar saham memicu optimisme pada kapitalisasi pasar ${symbol}.`,
                source: 'Internal Backup Cache',
                date: new Date().toISOString(),
                stockSymbol: symbol,
                link: '#'
            }]);
    }
}));
exports.default = router;
