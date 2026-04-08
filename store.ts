import { create } from "zustand";
import { io, Socket } from "socket.io-client";
import axios from "axios";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface User {
  _id: string;
  fullName: string;
  profilePic: string;
  status: string;
  isBot?: number;
}

interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text: string;
  image?: string;
  createdAt: string;
}

interface ChatState {
  authUser: User | null;
  selectedUser: User | null;
  messages: Message[];
  onlineUsers: string[];
  socket: Socket | null;
  users: User[];
  typingUser: string | null;
  
  setAuthUser: (user: User | null) => Promise<void>;
  updateProfilePic: (pic: string) => Promise<void>;
  updateStatus: (status: string) => Promise<void>;
  setSelectedUser: (user: User | null) => Promise<void>;
  getUsers: () => Promise<void>;
  clearMessages: () => Promise<void>;
  connectSocket: () => void;
  disconnectSocket: () => void;
  sendMessage: (text: string, image?: string) => void;
  addMessage: (message: Message) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  authUser: null,
  selectedUser: null,
  messages: [],
  onlineUsers: [],
  socket: null,
  users: [],
  typingUser: null,

  setAuthUser: async (user) => {
    if (user) {
      try {
        const res = await axios.post("/api/login", {
          id: user._id,
          fullName: user.fullName,
          profilePic: user.profilePic
        });
        const loggedInUser = { ...res.data, _id: res.data.id };
        set({ authUser: loggedInUser });
        get().connectSocket();
        get().getUsers();
      } catch (error) {
        console.error("Login failed", error);
      }
    } else {
      get().disconnectSocket();
      set({ authUser: null, selectedUser: null, messages: [], users: [] });
    }
  },

  updateProfilePic: async (pic) => {
    const { authUser } = get();
    if (authUser) {
      try {
        const res = await axios.post("/api/profile", {
          id: authUser._id,
          profilePic: pic
        });
        set({ authUser: { ...authUser, profilePic: res.data.profilePic } });
      } catch (error) {
        console.error("Profile update failed", error);
      }
    }
  },

  updateStatus: async (status) => {
    const { authUser } = get();
    if (authUser) {
      try {
        const res = await axios.post("/api/profile", {
          id: authUser._id,
          status: status
        });
        set({ authUser: { ...authUser, status: res.data.status } });
      } catch (error) {
        console.error("Status update failed", error);
      }
    }
  },

  setSelectedUser: async (user) => {
    set({ selectedUser: user });
    if (user && get().authUser) {
      try {
        const res = await axios.get(`/api/messages/${get().authUser?._id}/${user._id}`);
        // Map SQLite fields to frontend fields if needed
        const mappedMessages = res.data.map((m: any) => ({
          ...m,
          _id: m.id
        }));
        set({ messages: mappedMessages });
      } catch (error) {
        console.error("Failed to fetch messages", error);
      }
    }
  },

  getUsers: async () => {
    const { authUser } = get();
    if (!authUser) return;
    try {
      const res = await axios.get(`/api/users?excludeId=${authUser._id}`);
      const mappedUsers = res.data.map((u: any) => ({
        ...u,
        _id: u.id
      }));
      set({ users: mappedUsers });
    } catch (error) {
      console.error("Failed to fetch users", error);
    }
  },

  clearMessages: async () => {
    const { authUser, selectedUser } = get();
    if (authUser && selectedUser) {
      try {
        await axios.delete(`/api/messages/${authUser._id}/${selectedUser._id}`);
        set({ messages: [] });
      } catch (error) {
        console.error("Failed to clear messages", error);
      }
    }
  },

  connectSocket: () => {
    const { authUser, socket } = get();
    if (!authUser || socket?.connected) return;

    const newSocket = io("/", {
      query: { userId: authUser._id },
    });

    newSocket.connect();
    set({ socket: newSocket });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
    });

    newSocket.on("getOnlineUsers", (users: string[]) => {
      set({ onlineUsers: users });
    });

    newSocket.on("newMessage", (message: any) => {
      const { selectedUser, messages } = get();
      const normalizedMessage = {
        ...message,
        _id: message._id || message.id || Math.random().toString(36).substring(7)
      };
      
      if (selectedUser && (normalizedMessage.senderId === selectedUser._id || normalizedMessage.receiverId === selectedUser._id)) {
        // Prevent duplicate messages by ID
        const isDuplicate = messages.some(m => m._id === normalizedMessage._id);
        if (!isDuplicate) {
          set((state) => ({ messages: [...state.messages, normalizedMessage] }));
        }
      }
    });

    newSocket.on("messageSent", (message: any) => {
      const { messages } = get();
      const normalizedMessage = {
        ...message,
        _id: message._id || message.id
      };

      // Find the optimistic message and replace it
      const optimisticIdx = messages.findIndex(m => 
        m._id.startsWith("temp-") && 
        m.text === normalizedMessage.text && 
        m.senderId === normalizedMessage.senderId
      );

      if (optimisticIdx !== -1) {
        const newMessages = [...messages];
        newMessages[optimisticIdx] = normalizedMessage;
        set({ messages: newMessages });
      }
    });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket?.connected) socket.disconnect();
    set({ socket: null });
  },

  sendMessage: (text, image) => {
    const { socket, authUser, selectedUser } = get();
    if (!socket || !authUser || !selectedUser) return;

    const messageData = {
      senderId: authUser._id,
      receiverId: selectedUser._id,
      text,
      image,
      createdAt: new Date().toISOString(),
    };

    socket.emit("sendMessage", messageData);

    // AI Response logic
    if (selectedUser.isBot) {
      set({ typingUser: selectedUser._id });
      // Clear any existing timeout to debounce
      if ((window as any).aiTimeout) clearTimeout((window as any).aiTimeout);

      (window as any).aiTimeout = setTimeout(async () => {
        try {
          const { messages } = get();
          // Get last 10 messages for context
          const lastMessages = messages.slice(-10).map(m => 
            `${m.senderId === authUser._id ? 'User' : selectedUser.fullName}: ${m.text}`
          ).join('\n');

          const systemPrompt = `You are ${selectedUser.fullName}. Your status is: "${selectedUser.status}". 
          Reply to the user in your unique persona. Keep it concise, natural, and WhatsApp-like. 
          Do not use markdown, just plain text.
          
          Recent conversation:
          ${lastMessages}`;
          
          if (!process.env.GEMINI_API_KEY) {
            console.warn("GEMINI_API_KEY is missing. AI response will be simulated.");
            const simulatedReply = {
              senderId: selectedUser._id,
              receiverId: authUser._id,
              text: `[Simulated] Hello! I'm ${selectedUser.fullName}. I'm currently in "offline" mode because the AI key is not configured, but I can still see your message: "${text}"`,
              createdAt: new Date().toISOString(),
            };
            socket.emit("sendMessage", simulatedReply);
            return;
          }

          // Simple retry logic for 500 errors
          let response;
          let attempts = 0;
          const maxAttempts = 3;

          while (attempts < maxAttempts) {
            try {
              response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: text.trim() || "Sent an image",
                config: { systemInstruction: systemPrompt }
              });
              break;
            } catch (err: any) {
              attempts++;
              if (attempts >= maxAttempts) throw err;
              console.warn(`AI attempt ${attempts} failed, retrying...`, err);
              await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
            }
          }

          if (!response || !response.text) throw new Error("No response from AI");

          const aiReply = {
            senderId: selectedUser._id,
            receiverId: authUser._id,
            text: response.text.trim(),
            createdAt: new Date().toISOString(),
          };

          socket.emit("sendMessage", aiReply);
          set({ typingUser: null });
        } catch (error) {
          console.error("AI Response failed", error);
          set({ typingUser: null });
          const errorReply = {
            senderId: selectedUser._id,
            receiverId: authUser._id,
            text: "Sorry, I'm having a bit of a moment. Can we try again in a second?",
            createdAt: new Date().toISOString(),
          };
          socket.emit("sendMessage", errorReply);
        }
      }, 1500);
    }
    
    // Optimistic update
    const tempMessage: Message = {
      ...messageData,
      _id: "temp-" + Math.random().toString(36).substring(7),
    };
    set((state) => ({ messages: [...state.messages, tempMessage] }));
  },

  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
}));
