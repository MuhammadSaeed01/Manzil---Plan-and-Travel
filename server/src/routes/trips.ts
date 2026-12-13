import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, verifyToken } from '../middleware/authMiddleware';

const router = Router();
const prisma = new PrismaClient();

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
  if (!destination || typeof destination !== 'string') {
    return res.status(400).json({ error: 'Destination is required' });
  }

  try {
    const trip = await prisma.trip.create({
      data: {
        userId: req.userId!,
        destination: destination.trim(),
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        persons: typeof persons === 'number' ? persons : 1,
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

router.get('/:id', verifyToken, async (req: AuthRequest, res: Response) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid trip ID' });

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
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid trip ID' });

  try {
    const existing = await prisma.trip.findFirst({ where: { id, userId: req.userId } });
    if (!existing) return res.status(404).json({ error: 'Trip not found' });

    const { destination, startDate, endDate, persons, travelType, ageRange, budget, interests, itinerary } = req.body;
    const data: Record<string, any> = {};

    if (destination !== undefined) data.destination = destination;
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null;
    if (persons !== undefined) data.persons = Number(persons) || 1;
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
  if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid trip ID' });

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
