import { Router } from 'express';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public: anyone can browse events.
router.get('/', async (_req, res) => {
  const events = await Event.find().sort({ date: 1 });
  res.json(events);
});

router.get('/:id', async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  res.json(event);
});

// Admin only: create/update/delete events.
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, description, date, time, location, category, price, capacity, image } = req.body;
    if (!title || !date) {
      return res.status(400).json({ error: 'Title and date are required.' });
    }
    const event = await Event.create({
      title, description, date, time, location, category,
      price: Number(price) || 0,
      capacity: Number(capacity) || 0,
      registered: 0,
      image: image || ''
    });
    res.status(201).json(event);
  } catch (err) {
    res.status(500).json({ error: 'Could not create event.', details: err.message });
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, description, date, time, location, category, price, capacity, image } = req.body;
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { title, description, date, time, location, category, price, capacity, image },
      { new: true, runValidators: true }
    );
    if (!event) return res.status(404).json({ error: 'Event not found.' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: 'Could not update event.', details: err.message });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  // Clean up any bookings that referenced this event.
  await Booking.deleteMany({ event: event._id });
  res.json({ success: true });
});

export default router;
