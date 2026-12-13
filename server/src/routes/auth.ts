import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AuthRequest, getJwtSecret, verifyToken } from '../middleware/authMiddleware';

const router = Router();
const JWT_EXPIRES_IN = '7d';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };
}

function setTokenCookie(res: Response, token: string) {
  res.cookie('token', token, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function sanitizeUser(user: { id: number; name: string; email: string; location?: string | null }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    location: user.location || 'India',
  };
}

router.post('/signup', async (req: Request, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !EMAIL_REGEX.test(email) || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required' });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashed, location: 'India' },
    });

    const token = jwt.sign({ userId: user.id }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
    setTokenCookie(res, token);
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (e) {
    console.error('Signup error:', e);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!EMAIL_REGEX.test(email) || !password) {
    return res.status(400).json({ error: 'Valid email and password are required' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
    setTokenCookie(res, token);
    res.json({ user: sanitizeUser(user), token });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/demo', async (_req: Request, res: Response) => {
  const demoEmail = 'demo@manzilmaps.com';
  try {
    let user = await prisma.user.findUnique({ where: { email: demoEmail } });
    if (!user) {
      const hashed = await bcrypt.hash('demo-manzil-2026', 10);
      user = await prisma.user.create({
        data: {
          name: 'Demo Traveler',
          email: demoEmail,
          password: hashed,
          location: 'Mumbai, India',
        },
      });
    }
    const token = jwt.sign({ userId: user.id }, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
    setTokenCookie(res, token);
    res.json({ user: sanitizeUser(user), token });
  } catch (e) {
    console.error('Demo login error:', e);
    res.status(500).json({ error: 'Demo login failed' });
  }
});

router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('token', cookieOptions());
  res.json({ message: 'Logged out' });
});

router.get('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(401).json({ error: 'User not found' });
    res.json({ user: sanitizeUser(user) });
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
});

router.put('/me', verifyToken, async (req: AuthRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : undefined;
  const location = typeof req.body?.location === 'string' ? req.body.location.trim() : undefined;

  if (name !== undefined && !name) {
    return res.status(400).json({ error: 'Name cannot be empty' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        ...(name ? { name } : {}),
        ...(location !== undefined ? { location } : {}),
      },
    });
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    console.error('Update profile error:', e);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.post('/change-password', verifyToken, async (req: AuthRequest, res: Response) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Current password and new password (min 6 chars) are required' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(401).json({ error: 'Current password is incorrect' });

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.userId },
      data: { password: hashed },
    });
    res.json({ message: 'Password updated successfully' });
  } catch (e) {
    console.error('Change password error:', e);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

export default router;
