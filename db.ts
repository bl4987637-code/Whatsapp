import Database from "better-sqlite3";
import path from "path";

const db = new Database("whatsapp.db");
db.pragma('foreign_keys = ON');

// Migration: Add status column if it doesn't exist
try {
  db.prepare("SELECT status FROM users LIMIT 1").get();
} catch (e) {
  try {
    db.exec("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'Hey there! I am using WhatsApp.'");
    console.log("Migration: Added status column to users table");
  } catch (err) {
    console.error("Migration failed (status):", err);
  }
}

// Migration: Add isBot column if it doesn't exist
try {
  db.prepare("SELECT isBot FROM users LIMIT 1").get();
} catch (e) {
  try {
    db.exec("ALTER TABLE users ADD COLUMN isBot INTEGER DEFAULT 0");
    console.log("Migration: Added isBot column to users table");
  } catch (err) {
    console.error("Migration failed (isBot):", err);
  }
}

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    fullName TEXT NOT NULL,
    profilePic TEXT,
    status TEXT DEFAULT 'Hey there! I am using WhatsApp.',
    isBot INTEGER DEFAULT 0,
    lastSeen DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed bots
const bots = [
  { id: 'bot-elon', fullName: 'Elon Musk', profilePic: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Elon', status: 'Occupying Mars 🚀', isBot: 1 },
  { id: 'bot-sherlock', fullName: 'Sherlock Holmes', profilePic: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sherlock', status: 'The game is afoot! 🔍', isBot: 1 },
  { id: 'bot-ramsay', fullName: 'Gordon Ramsay', profilePic: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Gordon', status: 'WHERE IS THE LAMB SAUCE?! 🥩', isBot: 1 },
  { id: 'bot-ariel', fullName: 'Ariel', profilePic: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ariel', status: 'Part of your world 🧜‍♀️', isBot: 1 }
];

// Cleanup: Remove any user named 'Divya' and their messages
const usersToDelete = db.prepare("SELECT id FROM users WHERE fullName LIKE '%Divya%'").all() as { id: string }[];
usersToDelete.forEach(u => {
  db.prepare("DELETE FROM messages WHERE senderId = ? OR receiverId = ?").run(u.id, u.id);
  db.prepare("DELETE FROM users WHERE id = ?").run(u.id);
});

bots.forEach(bot => {
  db.prepare(`
    INSERT INTO users (id, fullName, profilePic, status, isBot)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      fullName = excluded.fullName,
      profilePic = excluded.profilePic,
      status = excluded.status,
      isBot = excluded.isBot
  `).run(bot.id, bot.fullName, bot.profilePic, bot.status, bot.isBot);
});

db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    senderId TEXT NOT NULL,
    receiverId TEXT NOT NULL,
    text TEXT,
    image TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (senderId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiverId) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export interface User {
  id: string;
  fullName: string;
  profilePic: string;
  status: string;
  isBot: number;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  image?: string;
  createdAt: string;
}

export const dbService = {
  // User operations
  upsertUser: (user: Partial<User> & { id: string, fullName: string }) => {
    const existing = dbService.getUser(user.id);
    const finalUser = {
      id: user.id,
      fullName: user.fullName,
      profilePic: user.profilePic ?? existing?.profilePic ?? "",
      status: user.status ?? existing?.status ?? "Hey there! I am using WhatsApp.",
      isBot: user.isBot ?? existing?.isBot ?? 0
    };

    const stmt = db.prepare(`
      INSERT INTO users (id, fullName, profilePic, status, isBot)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        fullName = excluded.fullName,
        profilePic = excluded.profilePic,
        status = excluded.status,
        isBot = excluded.isBot
    `);
    stmt.run(finalUser.id, finalUser.fullName, finalUser.profilePic, finalUser.status, finalUser.isBot);
    return finalUser;
  },

  getUsers: (excludeId?: string) => {
    const stmt = db.prepare("SELECT * FROM users WHERE id != ?");
    return stmt.all(excludeId || "") as User[];
  },

  getUser: (id: string) => {
    const stmt = db.prepare("SELECT * FROM users WHERE id = ?");
    return stmt.get(id) as User | undefined;
  },

  // Message operations
  saveMessage: (msg: Message) => {
    try {
      const stmt = db.prepare(`
        INSERT INTO messages (id, senderId, receiverId, text, image, createdAt)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      stmt.run(msg.id, msg.senderId, msg.receiverId, msg.text, msg.image || null, msg.createdAt);
      return msg;
    } catch (error) {
      console.error("Failed to save message:", error);
      return null;
    }
  },

  getChatHistory: (user1: string, user2: string) => {
    const stmt = db.prepare(`
      SELECT * FROM messages 
      WHERE (senderId = ? AND receiverId = ?) 
         OR (senderId = ? AND receiverId = ?)
      ORDER BY createdAt ASC
    `);
    return stmt.all(user1, user2, user2, user1) as Message[];
  },

  clearChatHistory: (user1: string, user2: string) => {
    const stmt = db.prepare(`
      DELETE FROM messages 
      WHERE (senderId = ? AND receiverId = ?) 
         OR (senderId = ? AND receiverId = ?)
    `);
    return stmt.run(user1, user2, user2, user1);
  }
};
