import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', async (req: Request, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

  if (!name || !EMAIL_REGEX.test(email) || !message) {
    return res.status(400).json({ error: 'Name, valid email, and message are required' });
  }

  if (message.length > 5000) {
    return res.status(400).json({ error: 'Message exceeds 5000 characters' });
  }

  try {
    const created = await prisma.contactMessage.create({
      data: {
        name: name.slice(0, 120),
        email: email.slice(0, 180),
        subject: subject ? subject.slice(0, 200) : null,
        message,
      },
    });
    res.status(201).json({
      id: created.id,
      message: 'Message received! We will respond shortly.',
    });
  } catch (e) {
    console.error('Contact message error:', e);
    res.status(500).json({ error: 'Failed to save message' });
  }
});

export default router;
