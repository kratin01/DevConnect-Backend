import express from 'express';
import { authUser } from '../middlewares/auth.js';
import { profileUpdate } from '../utils/validation.js';
import User from '../models/user.js';
const router = express.Router();

router.get('/profile', authUser, (req, res) => res.json(req.user));
router.patch('/profile/edit', authUser, async (req, res) => {
  let updates;
  try {
    updates = profileUpdate(req.body);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  req.user.set(updates);
  await req.user.save();
  res.json({ user: req.user });
});
router.put('/profile/saved/:id', authUser, async (req, res) => {
  const { id } = req.params;
  const save = req.body?.saved;
  if (
    typeof save !== 'boolean' ||
    !/^[a-f0-9]{24}$/i.test(id) ||
    req.user.id === id ||
    !(await User.exists({ _id: id }))
  ) {
    return res.status(400).json({ message: 'Choose a valid developer.' });
  }
  const change = save ? { $addToSet: { saved: id } } : { $pull: { saved: id } };
  const updated = await User.findByIdAndUpdate(req.user._id, change, { new: true }).select('saved');
  res.json({ saved: updated.saved });
});
export default router;
