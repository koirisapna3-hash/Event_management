import { Router } from 'express';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Admin only: list every registered user.
router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const users = await User.find().sort({ createdAt: 1 });
  res.json(users);
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.role === 'admin') {
    return res.status(400).json({ error: 'Admin accounts cannot be deleted.' });
  }

  await user.deleteOne();
  await Booking.deleteMany({ user: user._id });

  res.json({ success: true });
});

export default router;
