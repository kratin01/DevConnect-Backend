import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import { sessionUser } from "../middlewares/auth.js";
import Chat from "../models/chat.js";
import ConnectionRequest from "../models/connectionRequest.js";

const room = (user, target) => [user, target].sort().join(":");

export async function connected(userId, targetUserId) {
  if (typeof targetUserId !== "string" || !/^[a-f0-9]{24}$/i.test(targetUserId)) return false;
  return ConnectionRequest.exists({
    status: "accepted",
    $or: [
      { fromUserId: userId, toUserId: targetUserId },
      { fromUserId: targetUserId, toUserId: userId },
    ],
  });
}

export default function initializeSocket(server, prefix) {
  const io = new Server(server, {
    path: prefix + "/socket.io",
    cors: {
      origin: process.env.CLIENT_ORIGIN || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173",
      credentials: true,
    },
  });
  io.engine.use(cookieParser());
  io.use(async (socket, next) => {
    try {
      const user = await sessionUser(socket.request.cookies.token);
      socket.data.user = { senderId: String(user._id), firstName: user.firstName, lastName: user.lastName };
      next();
    } catch { next(new Error("Please sign in again")); }
  });

  io.on("connection", socket => {
    const sender = socket.data.user;
    const userId = sender.senderId;

    socket.on("joinChat", async (payload, done) => {
      const target = payload?.targetUserId;
      try {
        if (!(await connected(userId, target))) return done?.(false);
        await socket.join(room(userId, target));
        done?.(true);
      } catch { if (typeof done === "function") done(false); }
    });

    socket.on("sendMessage", async (payload, done) => {
      const target = payload?.targetUserId;
      const text = typeof payload?.text === "string" ? payload.text.trim() : "";
      try {
        if (!text || text.length > 4000 || !(await connected(userId, target))) return done?.(false);
        const participants = [userId, target].sort();
        const existing = await Chat.findOne({ participants: { $all: participants } }).select("_id");
        const message = { senderId: userId, text };
        const chat = existing
          ? await Chat.findByIdAndUpdate(existing._id, { $push: { messages: message } },
              { new: true, runValidators: true, projection: { messages: { $slice: -1 } } })
          : await Chat.create({ participants, messages: [message] });
        io.to(room(userId, target)).emit("messageReceived", {
          ...sender, text, _id: chat.messages[0]._id,
        });
        done?.(true);
      } catch { if (typeof done === "function") done(false); }
    });
  });
  return io;
}
