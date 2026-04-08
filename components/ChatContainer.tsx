import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store";
import { format } from "date-fns";
import { MoreVertical, Phone, Video, Search, Trash2, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function ChatContainer() {
  const { messages, selectedUser, authUser, clearMessages, typingUser } = useChatStore();
  const [showMenu, setShowMenu] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleClearChat = async () => {
    await clearMessages();
    setShowClearConfirm(false);
    setShowMenu(false);
  };

  if (!selectedUser) return null;

  return (
    <div className="flex-1 flex flex-col h-full bg-wa-bg relative overflow-hidden">
      {/* Chat Header */}
      <div className="px-4 py-2 bg-[#f0f2f5] border-b border-gray-200 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <motion.img
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            src={selectedUser.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser.fullName}`}
            alt={selectedUser.fullName}
            className="w-10 h-10 rounded-full object-cover border border-gray-200"
          />
          <div>
            <h3 className="font-semibold text-gray-900 leading-tight">{selectedUser.fullName}</h3>
            <p className="text-[11px] text-gray-500">
              {typingUser === selectedUser._id ? (
                <span className="text-wa-light font-bold animate-pulse">typing...</span>
              ) : (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                  Online
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-5 text-gray-500 relative">
          <Video size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <Phone size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <div className="h-6 w-[1px] bg-gray-300 mx-1" />
          <Search size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <div className="relative">
            <MoreVertical 
              size={20} 
              className="cursor-pointer hover:text-gray-700 transition-colors" 
              onClick={() => setShowMenu(!showMenu)}
            />
            
            <AnimatePresence>
              {showMenu && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-20" 
                    onClick={() => setShowMenu(false)} 
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    className="absolute right-0 top-8 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-30 origin-top-right"
                  >
                    <button
                      onClick={() => {
                        setShowClearConfirm(true);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                    >
                      <Trash2 size={18} />
                      <span className="font-medium">Clear Chat</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-gray-300/50">
        <AnimatePresence initial={false}>
          {messages.map((message, index) => {
            const isSentByMe = message.senderId === authUser?._id;
            return (
              <motion.div
                key={message._id || `msg-${index}-${message.createdAt}`}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${isSentByMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] md:max-w-[65%] px-3 py-1.5 rounded-xl shadow-sm relative group ${
                    isSentByMe
                      ? "bg-wa-bubble-sent text-gray-800 rounded-tr-none"
                      : "bg-wa-bubble-received text-gray-800 rounded-tl-none"
                  }`}
                >
                  {message.image && (
                    <div className="mb-2 mt-1 rounded-lg overflow-hidden border border-black/5 bg-gray-50/50 min-h-[100px] flex items-center justify-center relative group/img">
                      <img
                        src={message.image}
                        alt="attachment"
                        className="max-w-full h-auto object-contain max-h-[400px] block transition-transform group-hover/img:scale-[1.01]"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "https://placehold.co/400x300?text=Image+Not+Found";
                        }}
                      />
                      <motion.a
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        href={message.image}
                        download={`whatsapp-image-${message._id}.png`}
                        className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover/img:opacity-100 transition-opacity hover:bg-black/70 backdrop-blur-sm"
                        title="Download Image"
                        onClick={(e) => {
                          if (message.image?.startsWith('data:')) {
                            e.preventDefault();
                            const link = document.createElement('a');
                            link.href = message.image;
                            link.download = `whatsapp-image-${message._id}.png`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }
                        }}
                      >
                        <Download size={16} />
                      </motion.a>
                    </div>
                  )}
                  <p className="text-[14.5px] pr-14 whitespace-pre-wrap break-words leading-relaxed">{message.text}</p>
                  <span className="text-[10px] text-gray-400 absolute bottom-1.5 right-2 flex items-center gap-1 font-medium">
                    {format(new Date(message.createdAt), "HH:mm")}
                    {isSentByMe && (
                      <span className="text-blue-500">
                        <svg viewBox="0 0 16 15" width="16" height="15" fill="currentColor">
                          <path d="M15.01 3.316l-.478-.372a.365.365 0 0 0-.51.063L8.666 9.879a.32.32 0 0 1-.484.033l-3.583-3.235a.348.348 0 0 0-.493.01l-.47.481a.372.372 0 0 0 .012.526l4.59 4.137a.32.32 0 0 0 .46-.013l5.38-6.596a.365.365 0 0 0-.068-.512zm-4.434 0l-.478-.372a.365.365 0 0 0-.51.063L4.232 9.879a.32.32 0 0 1-.484.033L.165 6.677a.348.348 0 0 0-.493.01l-.47.481a.372.372 0 0 0 .012.526l4.59 4.137a.32.32 0 0 0 .46-.013l5.38-6.596a.365.365 0 0 0-.068-.512z" />
                        </svg>
                      </span>
                    )}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        
        {typingUser === selectedUser._id && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-start"
          >
            <div className="bg-wa-bubble-received px-4 py-3 rounded-xl rounded-tl-none shadow-sm">
              <div className="flex gap-1.5">
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-1.5 h-1.5 bg-wa-light rounded-full" />
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-wa-light rounded-full" />
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-wa-light rounded-full" />
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messageEndRef} />
      </div>

      {/* Clear Chat Confirmation Modal */}
      <AnimatePresence>
        {showClearConfirm && (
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
              className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-8">
                <h3 className="text-xl font-bold text-gray-900 mb-3">Clear Chat?</h3>
                <p className="text-[15px] text-gray-500 mb-8 leading-relaxed">
                  Are you sure you want to clear all messages in this chat? This action cannot be undone.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-5 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleClearChat}
                    className="px-5 py-2.5 text-sm font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-all shadow-md shadow-red-500/20 active:scale-95"
                  >
                    Clear Chat
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
