import jwt from "jsonwebtoken";
import User from "../models/user.js";

export async function sessionUser(token) {
  if (!token) throw new Error("Missing session");
  const { _id } = jwt.verify(token, process.env.JWT_SECRET);
  if (!_id) throw new Error("Missing user");
  const user = await User.findById(_id);
  if (!user) throw new Error("Unknown user");
  return user;
}

export const authUser = async (req, res, next) => {
  try {
    req.user = await sessionUser(req.cookies.token);
    next();
  } catch {
    res.status(401).send("Please login first");
  }
};
