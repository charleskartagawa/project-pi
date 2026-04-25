import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
  };
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.status(401).json({ error: 'Token is required' });

  try {
    const userPayload = jwt.verify(token, process.env.JWT_SECRET as string) as { id: number; email: string };
    
    // Strict DB Validation: Ensure user exists in the database
    const dbUser = await prisma.user.findUnique({ where: { id: userPayload.id } });
    if (!dbUser) {
      return res.status(403).json({ error: 'User session invalid. Please log in again.' });
    }

    req.user = userPayload;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};
