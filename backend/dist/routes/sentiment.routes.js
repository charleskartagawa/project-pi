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
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const parser = new rss_parser_1.default();
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateToken);
const NLP_SERVICE_URL = process.env.NLP_SERVICE_URL || 'http://127.0.0.1:8000';
const SOCIAL_DATA_PATH = path_1.default.join(__dirname, '../data/social_reference.json');
router.get('/analysis/:stockSymbol', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { stockSymbol } = req.params;
    const symbol = stockSymbol.toUpperCase();
    try {
        // 1. Fetch News (Formal) from Google News RSS
        const rssUrl = `https://news.google.com/rss/search?q=saham+${symbol}+when:7d&hl=id&gl=ID&ceid=ID:id`;
        const feed = yield parser.parseURL(rssUrl);
        let items = feed.items || [];
        items.sort((a, b) => new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime());
        const newsHeadlines = items.slice(0, 5).map((item) => item.title);
        if (newsHeadlines.length === 0) {
            newsHeadlines.push(`Emiten ${symbol} bergerak wajar mengikuti dinamika pasar modal Indonesia.`);
        }
        // 2. Fetch Annotated Social Data (Retail Psychology)
        let socialPosts = [];
        try {
            if (fs_1.default.existsSync(SOCIAL_DATA_PATH)) {
                const fileContent = fs_1.default.readFileSync(SOCIAL_DATA_PATH, 'utf-8');
                const socialData = JSON.parse(fileContent);
                socialPosts = socialData[symbol] || [];
            }
        }
        catch (e) {
            console.warn("Social reference data could not be loaded", e);
        }
        const payload = {
            stock_symbol: symbol,
            news_headlines: newsHeadlines,
            social_posts: socialPosts
        };
        const response = yield fetch(`${NLP_SERVICE_URL}/analysis/dynamic`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) {
            throw new Error('NLP service error');
        }
        const data = yield response.json();
        res.json(data);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch sentiment analysis' });
    }
}));
router.get('/metrics', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const response = yield fetch(`${NLP_SERVICE_URL}/metrics`);
        if (!response.ok) {
            throw new Error('NLP service error');
        }
        const data = yield response.json();
        res.json(data);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch metrics' });
    }
}));
exports.default = router;
