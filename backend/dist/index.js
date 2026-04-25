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
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const prisma_1 = __importDefault(require("./utils/prisma"));
const yahoo_finance2_1 = __importDefault(require("yahoo-finance2"));
const cron_1 = require("./jobs/cron");
const yahooFinance = new yahoo_finance2_1.default();
// Import Routes
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const portfolio_routes_1 = __importDefault(require("./routes/portfolio.routes"));
const sentiment_routes_1 = __importDefault(require("./routes/sentiment.routes"));
const stocks_routes_1 = __importDefault(require("./routes/stocks.routes"));
const news_routes_1 = __importDefault(require("./routes/news.routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Routes
app.use('/api/auth', auth_routes_1.default);
app.use('/api/portfolio', portfolio_routes_1.default);
app.use('/api/sentiment', sentiment_routes_1.default);
app.use('/api/stocks', stocks_routes_1.default);
app.use('/api/news', news_routes_1.default);
// Health Check
app.get('/api/health', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {}
    };
    try {
        const t0 = Date.now();
        yield prisma_1.default.$queryRaw `SELECT 1`;
        health.services.database = `connected (${Date.now() - t0}ms)`;
    }
    catch (e) {
        health.status = 'degraded';
        health.services.database = 'disconnected';
    }
    try {
        const t0 = Date.now();
        yield yahooFinance.quote('^IHSG'); // Ping Jakarta Composite Index
        health.services.yahoo_api = `active (${Date.now() - t0}ms)`;
    }
    catch (e) {
        health.status = 'degraded';
        health.services.yahoo_api = 'unreachable';
    }
    res.json(health);
}));
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    (0, cron_1.startCronJobs)();
});
