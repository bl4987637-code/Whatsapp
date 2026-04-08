import React, { useEffect, useState, useRef } from "react";
import { useChatStore } from "./store";
import Sidebar from "./components/Sidebar";
import ChatContainer from "./components/ChatContainer";
import MessageInput from "./components/MessageInput";
import { MessageSquare, LogOut, Camera, X, Pencil, Check, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const WhatsAppLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .018 5.396.015 12.03c0 2.12.554 4.189 1.605 6.04L0 24l6.117-1.605a11.803 11.803 0 005.925 1.585h.005c6.635 0 12.032-5.396 12.035-12.031a11.81 11.81 0 00-3.517-8.403z" />
  </svg>
);

export default function App() {
  const { authUser, setAuthUser, selectedUser, updateProfilePic, updateStatus } = useChatStore();
  const [name, setName] = useState("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const userId = name.toLowerCase().trim().replace(/\s+/g, '-');
    setAuthUser({
      _id: userId,
      fullName: name,
      profilePic: "",
      status: "Hey there! I am using WhatsApp."
    });
  };

  const handleProfilePicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      updateProfilePic(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleStatusUpdate = () => {
    if (newStatus.trim()) {
      updateStatus(newStatus.trim());
      setIsEditingStatus(false);
    }
  };

  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md text-center border border-gray-100"
        >
          <motion.div 
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15 }}
            className="w-24 h-24 bg-wa-light rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-wa-light/20"
          >
            <WhatsAppLogo className="w-14 h-14 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gray-800 mb-3">Welcome to WhatsApp</h1>
          <p className="text-gray-500 mb-10">Connect with friends and family instantly</p>
          
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="relative">
              <input
                type="text"
                placeholder="Your Name"
                className="w-full px-5 py-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-wa-light focus:border-transparent outline-none transition-all text-lg"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="w-full bg-wa-light text-white font-bold py-4 rounded-xl hover:bg-wa-teal transition-all shadow-md hover:shadow-lg active:scale-[0.98]"
            >
              Start Chatting
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#dadbd3] flex items-center justify-center overflow-hidden">
      {/* WhatsApp Background Strip */}
      <div className="absolute top-0 left-0 w-full h-[127px] bg-wa-dark -z-10" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full h-full md:w-[95%] md:h-[95%] bg-white shadow-2xl flex overflow-hidden relative md:rounded-lg"
      >
        <Sidebar onProfileClick={() => {
          setNewStatus(authUser.status);
          setShowProfileModal(true);
        }} />
        
        <div className="flex-1 flex flex-col min-w-0">
          <AnimatePresence mode="wait">
            {selectedUser ? (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 flex flex-col min-w-0"
              >
                <ChatContainer />
                <MessageInput />
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center bg-[#f8f9fa] border-b-[6px] border-wa-light"
              >
                <div className="text-center max-w-md px-4">
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <WhatsAppLogo className="w-32 h-32 text-gray-200 mx-auto mb-8" />
                  </motion.div>
                  <h1 className="text-3xl font-light text-gray-600 mb-4">WhatsApp Web</h1>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    Send and receive messages without keeping your phone online.<br />
                    Use WhatsApp on up to 4 linked devices and 1 phone at the same time.
                  </p>
                  
                  <div className="mt-12 flex items-center justify-center gap-2 text-gray-400 text-xs">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z" />
                    </svg>
                    End-to-end encrypted
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Settings Overlay */}
        <AnimatePresence>
          {showProfileModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="bg-wa-dark p-5 flex items-center justify-between text-white">
                  <h2 className="text-xl font-medium">Profile Settings</h2>
                  <button onClick={() => setShowProfileModal(false)} className="hover:bg-white/10 p-2 rounded-full transition-colors">
                    <X size={24} />
                  </button>
                </div>
                <div className="p-8 flex flex-col items-center gap-8">
                  <div className="relative group">
                    <img
                      src={authUser.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${authUser.fullName}`}
                      alt="Profile"
                      className="w-44 h-44 rounded-full object-cover border-4 border-gray-50 shadow-md transition-transform group-hover:scale-[1.02]"
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/40 rounded-full flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Camera size={32} />
                      <span className="text-xs mt-2 uppercase font-bold tracking-wider">Change Profile Photo</span>
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleProfilePicChange} 
                      className="hidden" 
                      accept="image/*" 
                    />
                  </div>
                  <div className="w-full space-y-8">
                    <div className="space-y-1">
                      <label className="text-xs text-wa-teal font-bold uppercase tracking-widest">Your Name</label>
                      <p className="text-xl text-gray-800 border-b border-gray-100 py-3 font-medium">{authUser.fullName}</p>
                      <p className="text-xs text-gray-400">This name will be visible to your WhatsApp contacts.</p>
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs text-wa-teal font-bold uppercase tracking-widest">About</label>
                      <div className="flex items-center justify-between border-b border-gray-100 py-3">
                        {isEditingStatus ? (
                          <div className="flex-1 flex items-center gap-3">
                            <input
                              type="text"
                              className="flex-1 bg-transparent border-none focus:ring-0 text-lg text-gray-800 outline-none"
                              value={newStatus}
                              onChange={(e) => setNewStatus(e.target.value)}
                              autoFocus
                            />
                            <button onClick={handleStatusUpdate} className="text-wa-teal hover:scale-110 transition-transform">
                              <Check size={24} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="text-lg text-gray-800 truncate pr-4">{authUser.status}</p>
                            <button onClick={() => setIsEditingStatus(true)} className="text-gray-400 hover:text-wa-teal transition-colors">
                              <Pencil size={20} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Logout Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setAuthUser(null)}
        className="absolute bottom-6 right-6 bg-white p-4 rounded-full shadow-xl text-gray-400 hover:text-red-500 transition-colors z-10"
        title="Logout"
      >
        <LogOut size={24} />
      </motion.button>
    </div>
  );
}
