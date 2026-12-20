import { OAuth2Client } from 'google-auth-library';
import { randomBytes } from 'node:crypto';
import validator from 'validator';

const clientId = (
  process.env.GOOGLE_CLIENT_ID ??
  '860552564029-3p23h8ccldsu1tvndudvcno583tsns74.apps.googleusercontent.com'
).trim();
const verifier = new OAuth2Client();
const options = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export function challenge(req, res) {
  res.set('Cache-Control', 'no-store');
  if (!clientId) return res.json({ enabled: false });
  const nonce = randomBytes(32).toString('hex');
  res.cookie('dc_nonce', nonce, { ...options, maxAge: 30 * 60 * 1000 });
  res.json({ enabled: true, clientId, nonce });
}
export async function verifyGoogle(credential, challengeCookie, client = verifier) {
  if (
    !clientId ||
    typeof credential !== 'string' ||
    !credential ||
    credential.length > 10000 ||
    typeof challengeCookie !== 'string' ||
    !/^[a-f0-9]{64}$/.test(challengeCookie)
  ) {
    throw new Error('Google sign-in expired');
  }
  const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
  const { sub, email, email_verified, nonce, given_name, family_name, name } = ticket.getPayload();
  if (
    nonce !== challengeCookie ||
    typeof sub !== 'string' ||
    !sub ||
    email_verified !== true ||
    typeof email !== 'string' ||
    !validator.isEmail(email)
  )
    throw new Error('Invalid Google identity');
  return {
    sub,
    email: email.trim().toLowerCase(),
    firstName: (given_name?.trim() || name?.split(' ')[0] || 'Developer').slice(0, 50),
    lastName: (family_name?.trim() || '').slice(0, 50),
  };
}
export function clearChallenge(res) {
  res.clearCookie('dc_nonce', options);
}
