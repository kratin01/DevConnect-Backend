import validator from 'validator';

export function signupValidator(req) {
  const { firstName, lastName, email, password } = req.body || {};
  if ([firstName, lastName].some((n) => typeof n !== 'string' || !n.trim() || n.trim().length > 50)) {
    throw new Error('Enter your first and last name (up to 50 characters each).');
  }
  if (typeof email !== 'string' || !validator.isEmail(email.trim()))
    throw new Error('Enter a valid email address.');
  if (
    typeof password !== 'string' ||
    !validator.isStrongPassword(password) ||
    Buffer.byteLength(password) > 72
  )
    throw new Error(
      'Use at least 8 characters with uppercase, lowercase, a number and a symbol (up to 72 bytes).',
    );
}

export function profileUpdate(body) {
  const limits = {
    firstName: 50,
    lastName: 50,
    about: 250,
    role: 60,
    project: 100,
    github: 39,
    lookingFor: 40,
    gender: 40,
    profileUrl: 2048,
  };
  const result = {};
  for (const [key, value] of Object.entries(body || {})) {
    if (Object.hasOwn(limits, key)) {
      if (typeof value !== 'string' || value.trim().length > limits[key])
        throw new Error('Check the length of your profile fields.');
      result[key] = value.trim();
    } else if (key === 'skills') {
      if (
        !Array.isArray(value) ||
        value.length > 10 ||
        value.some((s) => typeof s !== 'string' || !s.trim() || s.trim().length > 28)
      )
        throw new Error('Use up to 10 skills with a maximum of 28 characters each.');
      result.skills = [...new Set(value.map((s) => s.trim()))];
    } else if (key === 'age' || key === 'portrait') {
      if (value === null || value === '') {
        result[key] = undefined;
        continue;
      }
      const n = Number(value);
      if (!Number.isInteger(n) || (key === 'age' ? n < 18 || n > 120 : n < 0 || n > 11))
        throw new Error('Check your age or avatar selection.');
      result[key] = n;
    } else throw new Error('That profile field cannot be changed.');
  }
  if (result.firstName === '') throw new Error('Enter your first name.');
  if (result.github && !/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(result.github))
    throw new Error('Enter your GitHub username without the URL.');
  if (
    result.profileUrl &&
    !validator.isURL(result.profileUrl, {
      protocols: ['https'],
      require_protocol: true,
      disallow_auth: true,
    })
  )
    throw new Error('Use an HTTPS image address.');
  return result;
}
