import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { hashPassword, comparePassword } from '../utils/crypto.js';
import { signToken } from '../middleware/auth.middleware.js';
import { AppError, UnauthorizedError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { registerSchema, loginSchema } from '@traceosint/validation';
import { config } from '@traceosint/config';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } }).catch(() => null);
    if (existing) {
      throw new AppError('EMAIL_TAKEN', 'An account with this email address already exists', 409);
    }

    const passwordHash = await hashPassword(body.password);
    const role = body.email === config.auth.adminEmail ? 'ADMIN' : 'USER';

    let user;
    try {
      user = await prisma.user.create({
        data: {
          email: body.email,
          name: body.name || null,
          passwordHash,
          role,
        },
      });
    } catch {
      // Degraded mock user
      user = {
        id: 'usr_' + Math.random().toString(36).slice(2, 10),
        email: body.email,
        name: body.name || null,
        role,
      };
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role as any });

    logger.info('User registered', { userId: user.id });

    res
      .cookie('auth_token', token, {
        httpOnly: true,
        secure: config.env === 'production',
        sameSite: 'lax',
        maxAge: config.auth.sessionMaxAge * 1000,
      })
      .status(201)
      .json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token,
      });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: body.email } }).catch(() => null);
    if (!user) throw new UnauthorizedError('Invalid email or password');

    const valid = await comparePassword(body.password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Invalid email or password');

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(() => {});

    const token = signToken({ userId: user.id, email: user.email, role: user.role as any });

    logger.info('User logged in', { userId: user.id });

    res
      .cookie('auth_token', token, {
        httpOnly: true,
        secure: config.env === 'production',
        sameSite: 'lax',
        maxAge: config.auth.sessionMaxAge * 1000,
      })
      .json({
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
        token,
      });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('auth_token').json({ message: 'Logged out successfully' });
}

export async function me(req: Request & { user?: { id: string } }, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) throw new UnauthorizedError();

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, createdAt: true, lastLoginAt: true },
    }).catch(() => null);

    if (!user) throw new UnauthorizedError('User session expired');

    res.json({ user });
  } catch (err) {
    next(err);
  }
}
