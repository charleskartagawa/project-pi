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
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log('Seeding database...');
        // Clean DB
        yield prisma.portfolioItem.deleteMany({});
        yield prisma.user.deleteMany({});
        // Create Demo User
        const password = yield bcryptjs_1.default.hash('password123', 10);
        const user = yield prisma.user.create({
            data: {
                email: 'demo@sahamcerdas.com',
                password,
                name: 'Demo User'
            }
        });
        // Create Demo Portfolios
        yield prisma.portfolioItem.createMany({
            data: [
                { userId: user.id, stockSymbol: 'BBCA', shares: 100, avgBuyPrice: 9000 },
                { userId: user.id, stockSymbol: 'GOTO', shares: 5000, avgBuyPrice: 85 },
                { userId: user.id, stockSymbol: 'TLKM', shares: 300, avgBuyPrice: 3800 }
            ]
        });
        console.log('Database seeded!');
    });
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(() => __awaiter(void 0, void 0, void 0, function* () {
    yield prisma.$disconnect();
}));
