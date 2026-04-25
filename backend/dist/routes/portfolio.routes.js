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
const prisma_1 = __importDefault(require("../utils/prisma"));
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticateToken);
router.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const portfolios = yield prisma_1.default.portfolioItem.findMany({
            where: { userId: req.user.id }
        });
        res.json(portfolios);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch portfolios' });
    }
}));
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
        const portfolio = yield prisma_1.default.portfolioItem.create({
            data: {
                userId: req.user.id,
                stockSymbol: stockSymbol.trim().toUpperCase(),
                shares: Number(shares),
                avgBuyPrice: Number(avgBuyPrice)
            }
        });
        res.status(201).json(portfolio);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to add portfolio item' });
    }
}));
router.put('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const { shares, avgBuyPrice } = req.body;
    try {
        const portfolio = yield prisma_1.default.portfolioItem.updateMany({
            where: { id: Number(id), userId: req.user.id },
            data: { shares, avgBuyPrice }
        });
        if (portfolio.count === 0)
            return res.status(404).json({ error: 'Not found' });
        res.json({ message: 'Portfolio updated successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update portfolio' });
    }
}));
router.delete('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    try {
        const portfolio = yield prisma_1.default.portfolioItem.deleteMany({
            where: { id: Number(id), userId: req.user.id }
        });
        if (portfolio.count === 0)
            return res.status(404).json({ error: 'Not found' });
        res.json({ message: 'Portfolio deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete portfolio' });
    }
}));
exports.default = router;
