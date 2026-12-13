import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, verifyToken } from '../middleware/authMiddleware';

const router = Router();

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseTrip(trip: any) {
  if (!trip) return trip;
  return {
    ...trip,
    ageRange: safeJsonParse(trip.ageRange, null),
    interests: safeJsonParse(trip.interests, []),
    itinerary: safeJsonParse(trip.itinerary, null),
  };
}

function parseOptionalDate(value: unknown): { valid: boolean; date: Date | null | undefined } {
  if (value === undefined) return { valid: true, date: undefined };
  if (value === null || value === '') return { valid: true, date: null };
  if (typeof value !== 'string' && !(value instanceof Date)) return { valid: false, date: undefined };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { valid: false, date: undefined };
  return { valid: true, date: parsed };
}

router.get('/shared/:shareId', async (req: Request, res: Response) => {
  const shareId = String(req.params.shareId || '').trim();
  if (!shareId) {
    return res.status(400).json({ error: 'Share ID is required' });
  }

  try {
    const trip = await prisma.trip.findUnique({ where: { shareToken: shareId } });
    if (!trip) {
      return res.status(404).json({ error: 'Shared trip not found' });
    }

    const parsed = parseTrip(trip);
    res.json({
      id: parsed.id,
      destination: parsed.destination,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      persons: parsed.persons,
      travelType: parsed.travelType,
      ageRange: parsed.ageRange,
      budget: parsed.budget,
      interests: parsed.interests,
      itinerary: parsed.itinerary,
      shareToken: parsed.shareToken,
    });
  } catch (e) {
    console.error('Get shared trip error:', e);
    res.status(500).json({ error: 'Failed to load shared trip' });
  }
});

router.get('/', verifyToken, async (req: AuthRequest, res: Response) => {
  try {
    const trips = await prisma.trip.findMany({
      where: { userId: req.userId },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(trips.map(parseTrip));
  } catch (e) {
    console.error('Get trips error:', e);
    res.status(500).json({ error: 'Failed to load trips' });
  }
});

router.post('/', verifyToken, async (req: AuthRequest, res: Response) => {
  const { destination, startDate, endDate, persons, travelType, ageRange, budget, interests, itinerary } = req.body;
  if (!destination || typeof destination !== 'string' || !destination.trim()) {
    return res.status(400).json({ error: 'Destination is required' });
  }

  const parsedStart = parseOptionalDate(startDate);
  const parsedEnd = parseOptionalDate(endDate);
  if (!parsedStart.valid || !parsedEnd.valid) {
    return res.status(400).json({ error: 'Invalid startDate or endDate format' });
  }

  try {
    const trip = await prisma.trip.create({
      data: {
        userId: req.userId!,
        destination: destination.trim(),
        startDate: parsedStart.date ?? undefined,
        endDate: parsedEnd.date ?? undefined,
        persons: typeof persons === 'number' && persons > 0 ? Math.min(1000, Math.round(persons)) : 1,
        travelType: travelType || undefined,
        ageRange: ageRange ? JSON.stringify(ageRange) : undefined,
        budget: budget || undefined,
        interests: interests ? JSON.stringify(interests) : undefined,
        itinerary: itinerary ? JSON.stringify(itinerary) : undefined,
      },
    });
    res.status(201).json(parseTrip(trip));
  } catch (e) {
    console.error('Create trip error:', e);
    res.status(500).json({ error: 'Failed to create trip' });
  }
});

router.post('/:id/share', verifyToken, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid trip ID' });

  try {
    const existing = await prisma.trip.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Trip not found' });

    const shareToken = existing.shareToken || crypto.randomBytes(12).toString('hex');
    const updated = existing.shareToken
      ? existing
      : await prisma.trip.update({ where: { id }, data: { shareToken } });

    res.json({
      shareToken: updated.shareToken,
      sharePath: `/shared/${updated.shareToken}`,
    });
  } catch (e) {
    console.error('Share trip error:', e);
    res.status(500).json({ error: 'Failed to generate share link' });
  }
});

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid trip ID' });

  try {
    const trip = await prisma.trip.findFirst({ where: { id, userId: req.userId } });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(parseTrip(trip));
  } catch (e) {
    console.error('Get trip error:', e);
    res.status(500).json({ error: 'Failed to load trip' });
  }
});

router.put('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid trip ID' });

  try {
    const existing = await prisma.trip.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Trip not found' });

    const { destination, startDate, endDate, persons, travelType, ageRange, budget, interests, itinerary } = req.body;
    const parsedStart = parseOptionalDate(startDate);
    const parsedEnd = parseOptionalDate(endDate);
    if (!parsedStart.valid || !parsedEnd.valid) {
      return res.status(400).json({ error: 'Invalid startDate or endDate format' });
    }

    const data: Record<string, any> = {};

    if (destination !== undefined) {
      if (typeof destination !== 'string' || !destination.trim()) {
        return res.status(400).json({ error: 'Destination cannot be empty' });
      }
      data.destination = destination.trim();
    }
    if (startDate !== undefined) data.startDate = parsedStart.date;
    if (endDate !== undefined) data.endDate = parsedEnd.date;
    if (persons !== undefined) data.persons = Math.max(1, Math.min(1000, Number(persons) || 1));
    if (travelType !== undefined) data.travelType = travelType;
    if (ageRange !== undefined) data.ageRange = ageRange ? JSON.stringify(ageRange) : null;
    if (budget !== undefined) data.budget = budget;
    if (interests !== undefined) data.interests = interests ? JSON.stringify(interests) : null;
    if (itinerary !== undefined) data.itinerary = itinerary ? JSON.stringify(itinerary) : null;

    const trip = await prisma.trip.update({
      where: { id },
      data,
    });
    res.json(parseTrip(trip));
  } catch (e) {
    console.error('Update trip error:', e);
    res.status(500).json({ error: 'Failed to update trip' });
  }
});

router.delete('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid trip ID' });

  try {
    const existing = await prisma.trip.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Trip not found' });

    await prisma.trip.delete({ where: { id } });
    res.json({ message: 'Trip deleted' });
  } catch (e) {
    console.error('Delete trip error:', e);
    res.status(500).json({ error: 'Failed to delete trip' });
  }
});

export default router;
