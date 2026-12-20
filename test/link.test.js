import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../src/models/user.js';
import router from '../src/routes/auth.js';
import bcrypt from 'bcryptjs';

function response() {
  return {
    code: 200,
    clearCookie() {},
    cookie() {},
    set() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(data) {
      this.data = JSON.parse(JSON.stringify(data));
      return this;
    },
  };
}

test('Google sign-in separates account creation and explicit password linking', async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const nonce = randomBytes(32).toString('hex');
  const email = 'sample@example.org';
  const pass = randomUUID();
  const me = new User({ firstName: 'Sample', password: await bcrypt.hash(pass, 4), email });
  const identity = { sub: randomUUID(), email, email_verified: true, nonce };
  t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({ getPayload: () => identity }));
  t.mock.method(User, 'findOne', ({ googleSub }) => ({
    select: async () => (me.googleSub === googleSub ? me : null),
  }));
  t.mock.method(User, 'exists', async ({ email }) => email === me.email);
  t.mock.method(User, 'findById', () => ({ select: async () => me }));
  t.mock.method(User, 'findOneAndUpdate', ({ _id }, update) => ({
    select: async () => {
      assert.equal(String(_id), me.id);
      me.googleSub = update.$set.googleSub;
      return me;
    },
  }));
  t.mock.method(User, 'create', async (data) => new User(data));
  const google = router.stack
    .find((r) => r.route.path === '/auth/google' && r.route.methods.post)
    .route.stack.at(-1).handle;
  const req = { cookies: { dc_nonce: nonce }, body: { credential: 'sample' } };
  assert.equal((await google(req, response())).code, 409);
  req.user = me;
  req.body.password = randomUUID();
  assert.equal((await google(req, response())).code, 403);
  req.body.password = pass;
  identity.email = 'other@example.org';
  assert.equal((await google(req, response())).code, 409);
  identity.email = email;
  const linked = await google(req, response());
  assert.ok(linked.data.user.googleLinked);
  assert.equal(linked.data.user.googleSub, undefined);
  assert.equal(linked.data.user.password, undefined);
  delete req.user;
  assert.equal((await google(req, response())).data.user._id, me.id);
  identity.email = 'new@example.org';
  identity.sub = randomUUID();
  const created = await google(req, response());
  assert.ok(created.data.created && created.data.savedUser.googleLinked);
  assert.notEqual(created.data.savedUser._id, me.id);
});
