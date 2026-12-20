import express from 'express';
import { authUser } from '../middlewares/auth.js';
import ConnectionRequest from '../models/connectionRequest.js';
import User from '../models/user.js';
import Chat from '../models/chat.js';

const router = express.Router();
const publicFields =
  'firstName lastName age gender profileUrl portrait about skills role github project lookingFor';
const involving = (id) => ({ $or: [{ fromUserId: id }, { toUserId: id }] });

async function network(id) {
  const rows = await ConnectionRequest.find({
    ...involving(id),
    status: { $in: ['accepted', 'interested', 'ignored'] },
  })
    .populate('fromUserId toUserId', publicFields)
    .sort({ updatedAt: -1 })
    .lean();
  const connections = [],
    received = [],
    sent = [],
    skipped = [];
  for (const row of rows) {
    if (!row.fromUserId || !row.toUserId) continue;
    const mine = String(row.fromUserId._id) === String(id);
    const peer = mine ? row.toUserId : row.fromUserId;
    const item = { _id: row._id, person: peer, note: row.note || '', createdAt: row.createdAt };
    if (row.status === 'accepted') connections.push(peer);
    else if (row.status === 'interested') (mine ? sent : received).push(item);
    else if (mine) skipped.push(item);
  }
  return { connections, received, sent, skipped };
}

router.get('/network', authUser, async (req, res) => {
  const id = req.user._id;
  const data = await network(id);
  const latest = {};
  if (data.connections.length) {
    const ids = new Set(data.connections.map((p) => String(p._id)));
    const chats = await Chat.find(
      { participants: id },
      { participants: 1, messages: { $slice: -1 } },
    ).lean();
    for (const chat of chats) {
      const peer = chat.participants.find((p) => String(p) !== String(id));
      if (chat.participants.length === 2 && ids.has(String(peer)) && chat.messages[0])
        latest[peer] = chat.messages[0];
    }
  }
  res.json({ ...data, latest });
});

// Retain the earlier routes for existing clients.
router.get('/user/requests/received', authUser, async (req, res) => {
  const requests = await ConnectionRequest.find({
    toUserId: req.user._id,
    status: 'interested',
  }).populate('fromUserId', publicFields);
  res.json({ requests });
});
router.get('/user/connections', authUser, async (req, res) => {
  res.json({ data: (await network(req.user._id)).connections });
});
router.get('/feed', authUser, async (req, res) => {
  const limit = Number(req.query.limit || 10),
    page = Number(req.query.page || 1);
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 100000
  )
    return res.status(400).json({ message: 'Invalid feed page.' });
  const id = req.user._id;
  const hidden = await ConnectionRequest.find(involving(id)).select('toUserId fromUserId').lean();
  const exclude = [
    id,
    ...hidden.map((row) => (String(row.fromUserId) === String(id) ? row.toUserId : row.fromUserId)),
  ];
  const people = await User.find({ _id: { $nin: exclude } })
    .select(publicFields)
    .sort({ _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  res.json(people);
});
export default router;
