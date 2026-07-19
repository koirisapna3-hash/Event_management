import { Router } from 'express';
import Event from '../models/Event.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// A logged-in user's own bookings.
router.get('/my', requireAuth, async (req, res) => {
  const bookings = await Booking.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(bookings);
});

// Admin: every booking, so payment methods/status can be managed.
router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const bookings = await Booking.find().sort({ createdAt: -1 });
  res.json(bookings);
});

// Create a booking (simulated payment + capacity check, done atomically so
// two people booking the last spot at once can't both succeed).
router.post('/', requireAuth, async (req, res) => {
  try {
    const { eventId, paymentMethod } = req.body;
    if (!eventId || !paymentMethod) {
      return res.status(400).json({ error: 'eventId and paymentMethod are required.' });
    }

    // Only increments `registered` if there is still room — avoids overbooking
    // under concurrent requests.
    const event = await Event.findOneAndUpdate(
      { _id: eventId, $expr: { $lt: ['$registered', '$capacity'] } },
      { $inc: { registered: 1 } },
      { new: true }
    );

    if (!event) {
      const exists = await Event.findById(eventId);
      if (!exists) return res.status(404).json({ error: 'Event not found.' });
      return res.status(409).json({ error: 'This event is fully booked.' });
    }

    const booking = await Booking.create({
      event: event._id,
      eventTitle: event.title,
      user: req.user.id,
      userEmail: req.user.email,
      status: 'Pending',
      paymentMethod,
      amount: event.price
    });

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: 'Booking failed.', details: err.message });
  }
});

// Cancel a booking — the owner or an admin can do this.
router.delete('/:id', requireAuth, async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });

  if (req.user.role !== 'admin' && booking.user.toString() !== req.user.id) {
    return res.status(403).json({ error: 'You can only cancel your own bookings.' });
  }

  await booking.deleteOne();
  await Event.findByIdAndUpdate(booking.event, { $inc: { registered: -1 } });

  res.json({ success: true });
});

// Admin: approve/reject a booking.
router.put('/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const { status } = req.body;
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: "status must be 'Approved' or 'Rejected'." });
  }
  const booking = await Booking.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  res.json(booking);
});

export default router;
