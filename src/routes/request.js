import express from 'express';
import { authUser } from '../middlewares/auth.js';
import User from '../models/user.js';
import ConnectionRequest from '../models/connectionRequest.js';
import { sendEmail } from '../utils/sendEmail.js';
import { getAcceptedRequestTemplate } from '../utils/emailTemplates.js';

const requestRouter = express.Router();

function refresh(req, request) {
  const io = req.app.get('io');
  if (!io) return;
  io.to('user:' + request.fromUserId).emit('networkChanged');
  if (request.status !== 'ignored') io.to('user:' + request.toUserId).emit('networkChanged');
}

requestRouter.delete('/request/:requestID', authUser, async (req, res) => {
  const { _id: fromUserId } = req.user;
  const _id = req.params.requestID;
  if (!/^[a-f0-9]{24}$/i.test(_id)) return res.status(400).json({ message: 'Invalid request.' });
  const row = await ConnectionRequest.findOneAndDelete({
    _id,
    fromUserId,
    status: { $in: ['interested', 'ignored'] },
  });
  if (!row) return res.status(404).json({ message: 'Request no longer available.' });
  refresh(req, row);
  res.json({ removed: _id });
});

requestRouter.post('/request/send/:status/:userID', authUser, async (req, res) => {
  try {
    const { status, userID } = req.params;

    const allowedStatus = ['interested', 'ignored'];
    if (!allowedStatus.includes(status)) {
      return res.status(400).json({ message: 'Status Not Allowed' });
    }
    const from_user = req.user;
    const note = req.body?.note ?? '';
    if (
      !/^[a-f0-9]{24}$/i.test(userID) ||
      from_user.id === userID.toLowerCase() ||
      typeof note !== 'string' ||
      note.trim().length > 240
    ) {
      return res
        .status(400)
        .json({ message: 'Check the developer and the length of your introduction.' });
    }
    const to_user = await User.findById({
      _id: userID,
    });
    if (!to_user) {
      return res.status(404).json({ message: 'User Not Found' });
    }

    const exisitingRequest = await ConnectionRequest.findOne({
      $or: [
        { toUserId: to_user._id, fromUserId: from_user._id },
        { toUserId: from_user._id, fromUserId: to_user._id },
      ],
    });
    if (exisitingRequest) {
      return res.status(400).json({ message: 'Request Already Exists' });
    }
    const newRequest = new ConnectionRequest({
      toUserId: to_user._id,
      fromUserId: from_user._id,
      status,
      note: status === 'interested' ? note.trim() : '',
      pair: [from_user.id, to_user.id].sort().join(':'),
    });
    await newRequest.save();

    refresh(req, newRequest);
    res.status(201).json({ data: newRequest });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: 'You already have a request with this developer.' });
    res.status(500).json({ message: 'Unable to update the request.' });
  }
});

requestRouter.post('/request/review/:status/:requestID', authUser, async (req, res) => {
  try {
    const { status, requestID } = req.params;
    const loggedInUser = req.user;
    const allowedStatus = ['accepted', 'rejected'];
    if (!allowedStatus.includes(status)) {
      return res.status(400).json({ message: 'Invalid Status' });
    }
    const request = await ConnectionRequest.findOneAndUpdate(
      {
        _id: requestID,
        toUserId: loggedInUser._id,
        status: 'interested',
      },
      { $set: { status } },
      { new: true },
    );
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    const data = request;
    refresh(req, request);

    try {
      if (status === 'accepted' && process.env.DISABLE_EMAIL === 'false' && process.env.SES_FROM) {
        const fromUser = await User.findById(request.fromUserId);

        const subject = 'Your Connection Request Has Been Accepted! 🎉';
        const htmlBody = await getAcceptedRequestTemplate(fromUser, loggedInUser);
        const textBody = `Hi ${fromUser.firstName}, your connection request to ${loggedInUser.firstName} has been accepted. You can now connect and collaborate with them!`;

        // Check if the template was loaded successfully
        if (htmlBody) {
          await sendEmail(subject, htmlBody, textBody, fromUser.email);
        }
      }
    } catch (error) {
      console.error('Error sending email:', error);
    }
    return res.status(200).json({
      message: `${loggedInUser.firstName} has ${
        status === 'accepted' ? 'accepted' : 'rejected'
      } the connection request`,
      data,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to update the request.' });
  }
});

export default requestRouter;
