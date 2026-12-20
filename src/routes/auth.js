import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/user.js';
import { signupValidator } from '../utils/validation.js';
import { authUser } from '../middlewares/auth.js';
import { challenge, verifyGoogle, clearChallenge } from '../utils/google.js';

const router = express.Router();
const cookie = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};
function session(res, user, created = false) {
  res.cookie('token', user.getJWT(), { ...cookie, maxAge: 8 * 3600000 });
  res.set('Cache-Control', 'no-store');
  return res.json(created ? { savedUser: user, created: true } : { user });
}
const conflict = (res) =>
  res
    .status(409)
    .json({ message: 'Sign in with your password first. You can connect Google from your profile.' });

router.post('/signup', async (req, res) => {
  try {
    signupValidator(req);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
  const { firstName, lastName, email, password } = req.body;
  try {
    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password: await bcrypt.hash(password, 12),
    });
    return session(res, user, true);
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({ message: 'An account with this email already exists. Try signing in.' });
    throw error;
  }
});
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user =
    typeof email === 'string' &&
    (await User.findOne({ email: email.trim().toLowerCase() }).select('+password +googleSub'));
  if (!user || !(await user.validatePassword(password)))
    return res.status(401).json({ message: 'Check your email and password or sign in with Google.' });
  return session(res, user);
});

async function google(req, res) {
  let info;
  try {
    info = await verifyGoogle(req.body?.credential, req.cookies.dc_nonce);
  } catch {
    return res
      .status(400)
      .json({ message: 'Google could not verify this sign-in. Refresh the page and try again.' });
  }
  const { email, firstName, lastName, sub } = info;
  const account = await User.findOne({ googleSub: sub }).select('+googleSub');
  try {
    if (req.user) {
      const me = await User.findById(req.user._id).select('+password +googleSub');
      if (!me || !(await me.validatePassword(req.body.password))) {
        return res.status(403).json({ message: 'Confirm your current password to link Google.' });
      }
      if (me.email !== email || me.googleSub || account)
        return res
          .status(409)
          .json({ message: 'Choose an unlinked Google account with the same email.' });
      const user = await User.findOneAndUpdate(
        { _id: me._id, googleSub: { $exists: false } },
        { $set: { googleSub: sub } },
        { new: true },
      ).select('+googleSub');
      if (!user) return conflict(res);
      clearChallenge(res);
      return session(res, user);
    }
    if (!account && (await User.exists({ email }))) return conflict(res);
    const user = account || (await User.create({ email, firstName, lastName, googleSub: sub }));
    clearChallenge(res);
    return session(res, user, !account);
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    throw error;
  }
}
router.get('/auth/google', challenge);
router.post('/auth/google', google);
router.post('/auth/google/link', authUser, google);
router.post('/logout', (_req, res) => {
  clearChallenge(res);
  res.clearCookie('token', cookie).json({ message: 'Signed out' });
});
export default router;
