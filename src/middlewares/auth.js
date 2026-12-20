import jwt from 'jsonwebtoken';
import User from '../models/user.js';

export async function sessionUser(token) {
  if (!token) throw new Error('Missing session');
  const { _id } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  if (typeof _id !== 'string' || !/^[a-f0-9]{24}$/i.test(_id)) throw new Error('Missing user');
  const user = await User.findById(_id).select('+googleSub');
  if (!user) throw new Error('Unknown user');
  return user;
}

export const authUser = async (req, res, next) => {
  try {
    req.user = await sessionUser(req.cookies.token);
    res.set('Cache-Control', 'private, no-store');
    next();
  } catch {
    res.status(401).send('Please login first');
  }
};
