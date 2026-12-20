import express from 'express';
import { authUser } from '../middlewares/auth.js';
import { connected } from '../utils/socket.js';
import Chat from '../models/chat.js';

const chatRouter = express.Router();

chatRouter.get('/chat/:targetUserId', authUser, async (req, res) => {
  const { targetUserId } = req.params;
  const userId = req.user._id;
  try {
    if (!(await connected(userId, targetUserId))) {
      return res.status(403).json({ message: 'Connect before opening a chat.' });
    }
    const chat = await Chat.findOne({
      participants: { $all: [userId, targetUserId], $size: 2 },
    }).populate('messages.senderId', 'firstName lastName');
    res.json(chat || { messages: [] });
  } catch {
    res.status(500).json({ message: 'Unable to load this conversation.' });
  }
});

export default chatRouter;
