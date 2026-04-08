import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { dbService } from "./db";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const userSocketMap: Record<string, Set<string>> = {}; // {userId: Set<socketId>}

  io.on("connection", (socket) => {
    const userId = socket.handshake.query.userId as string;
    if (userId) {
      if (!userSocketMap[userId]) userSocketMap[userId] = new Set();
      userSocketMap[userId].add(socket.id);
      console.log(`User connected: ${userId} with socket ${socket.id}. Total sockets: ${userSocketMap[userId].size}`);
    }

    io.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("sendMessage", (data) => {
      const { senderId, receiverId, text, image, createdAt } = data;
      
      const message = {
        id: Math.random().toString(36).substring(7),
        senderId,
        receiverId,
        text,
        image,
        createdAt: createdAt || new Date().toISOString()
      };

      // Save to DB
      dbService.saveMessage(message);

      // Emit to receiver's sockets
      const receiverSockets = userSocketMap[receiverId];
      if (receiverSockets) {
        receiverSockets.forEach(sid => {
          // Only skip the current socket if the sender is the same as the socket user
          // This prevents double messages when "talking to self" 
          // but allows bot replies (sent via user's socket) to be received.
          if (sid !== socket.id || senderId !== userId) {
            io.to(sid).emit("newMessage", message);
          }
        });
      }
      
      // Emit to sender's OTHER sockets (for multi-tab sync)
      // Only if receiver is different from sender (otherwise handled above)
      if (senderId !== receiverId) {
        const senderSockets = userSocketMap[senderId];
        if (senderSockets) {
          senderSockets.forEach(sid => {
            if (sid !== socket.id) io.to(sid).emit("newMessage", message);
          });
        }
      }
      
      socket.emit("messageSent", message);
    });

    socket.on("disconnect", () => {
      if (userId && userSocketMap[userId]) {
        userSocketMap[userId].delete(socket.id);
        if (userSocketMap[userId].size === 0) {
          delete userSocketMap[userId];
          console.log(`User fully disconnected: ${userId}`);
        }
        io.emit("getOnlineUsers", Object.keys(userSocketMap));
      }
    });
  });

  // API routes
  app.post("/api/login", (req, res) => {
    const { id, fullName, profilePic } = req.body;
    const user = dbService.upsertUser({ id, fullName, profilePic });
    res.json(user);
  });

  app.get("/api/users", (req, res) => {
    const excludeId = req.query.excludeId as string;
    const users = dbService.getUsers(excludeId);
    res.json(users);
  });

  app.get("/api/messages/:user1/:user2", (req, res) => {
    const { user1, user2 } = req.params;
    const messages = dbService.getChatHistory(user1, user2);
    res.json(messages);
  });

  app.delete("/api/messages/:user1/:user2", (req, res) => {
    const { user1, user2 } = req.params;
    dbService.clearChatHistory(user1, user2);
    res.json({ success: true });
  });

  app.post("/api/profile", (req, res) => {
    const { id, profilePic, status } = req.body;
    const user = dbService.getUser(id);
    if (user) {
      const updated = dbService.upsertUser({ 
        ...user, 
        profilePic: profilePic ?? user.profilePic,
        status: status ?? user.status 
      });
      res.json(updated);
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV}`);
  });
}

startServer();
