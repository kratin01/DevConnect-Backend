import mongoose, { Schema } from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import isEmail from 'validator/lib/isEmail.js';

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      required: true,
      unique: true,
      validate(value) {
        if (!isEmail(value)) {
          throw new Error('Please enter a valid email');
        }
      },
    },
    password: {
      type: String,
      select: false,
      required() {
        return !this.googleSub;
      },
    },
    googleSub: { type: String, unique: true, sparse: true, select: false },
    role: { type: String, trim: true, maxlength: 60 },
    project: { type: String, trim: true, maxlength: 100 },
    lookingFor: { type: String, trim: true, maxlength: 40 },
    github: { type: String, trim: true, maxlength: 39 },
    skills: { type: [String], default: undefined },
    portrait: { type: Number, min: 0, max: 11 },
    saved: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    about: {
      type: String,
      maxLength: 250,
      default: '',
    },
    age: {
      type: Number,
      min: [18, 'Age must be at least 18'],
    },
    gender: {
      type: String,
    },
    profileUrl: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, value) {
        delete value.password;
        if (value.googleSub) value.googleLinked = true;
        delete value.googleSub;
        return value;
      },
    },
  },
);

userSchema.methods.getJWT = function () {
  const user = this;
  const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
    expiresIn: '8h',
  });

  return token;
};

userSchema.methods.validatePassword = async function (userInputPassword) {
  const user = this;
  return (
    Boolean(user.password) &&
    typeof userInputPassword === 'string' &&
    bcrypt.compare(userInputPassword, user.password)
  );
};

export default mongoose.model('User', userSchema);
