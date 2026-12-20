import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { verifyGoogle } from '../src/utils/google.js';
import { profileUpdate } from '../src/utils/validation.js';
import User from '../src/models/user.js';

test('Google credentials must target this client, a verified email and this browser challenge', async () => {
  const nonce = randomBytes(32).toString('hex');
  const payload = {
    sub: 'sample',
    email: 'Test@example.org',
    email_verified: true,
    nonce,
    given_name: 'Test',
  };
  const client = {
    async verifyIdToken({ audience }) {
      assert.ok(audience.endsWith('.apps.googleusercontent.com'));
      return { getPayload: () => payload };
    },
  };
  const info = await verifyGoogle('test', nonce, client);
  assert.equal(info.email, 'test@example.org');
  await assert.rejects(verifyGoogle('test', randomBytes(32).toString('hex'), client));
  payload.email_verified = false;
  await assert.rejects(verifyGoogle('test', nonce, client));
});
test('private credentials never appear in JSON', () => {
  const user = new User({
    firstName: 'Test',
    email: 'test@example.org',
    googleSub: 'sample',
    password: randomBytes(16).toString('hex'),
  });
  const data = user.toJSON();
  assert.ok(data.googleLinked);
  assert.equal(data.password, undefined);
  assert.equal(data.googleSub, undefined);
});
test('profile edits validate skills, photo URLs and allowed fields', () => {
  assert.deepEqual(profileUpdate({ skills: ['React', ' React '] }).skills, ['React']);
  assert.throws(() => profileUpdate({ email: 'test@example.org' }));
  assert.throws(() => profileUpdate({ profileUrl: 'http://example.com' }));
  assert.throws(() => profileUpdate({ googleSub: 'other' }));
  assert.throws(() => profileUpdate({ skills: Array(11).fill('React') }));
});
