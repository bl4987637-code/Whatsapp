import { useChatStore } from "../store";
import { MessageSquare, Users, CircleDashed, MoreVertical, Search, Filter, Bot } from "lucide-react";
import { motion } from "motion/react";

const WhatsAppLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .018 5.396.015 12.03c0 2.12.554 4.189 1.605 6.04L0 24l6.117-1.605a11.803 11.803 0 005.925 1.585h.005c6.635 0 12.032-5.396 12.035-12.031a11.81 11.81 0 00-3.517-8.403z" />
  </svg>
);

export default function Sidebar({ onProfileClick }: { onProfileClick: () => void }) {
  const { selectedUser, setSelectedUser, onlineUsers, authUser, users } = useChatStore();

  // Sort users: Bots first, then others
  const sortedUsers = [...users].sort((a, b) => {
    if (a.isBot && !b.isBot) return -1;
    if (!a.isBot && b.isBot) return 1;
    return 0;
  });

  return (
    <div className="w-full md:w-[400px] h-full border-r border-gray-200 flex flex-col bg-white z-20">
      {/* Sidebar Header */}
      <div className="px-4 py-3 bg-[#f0f2f5] flex items-center justify-between">
        <motion.img
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          src={authUser?.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${authUser?.fullName}`}
          alt="Profile"
          className="w-10 h-10 rounded-full cursor-pointer object-cover border border-gray-200"
          onClick={onProfileClick}
        />
        <div className="flex items-center gap-5 text-gray-500">
          <Users size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <CircleDashed size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <MessageSquare size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
          <MoreVertical size={20} className="cursor-pointer hover:text-gray-700 transition-colors" />
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-2 bg-white flex items-center gap-2 border-b border-gray-50">
        <div className="flex-1 bg-[#f0f2f5] rounded-xl px-3 py-2 flex items-center gap-3">
          <Search size={18} className="text-gray-500" />
          <input
            type="text"
            placeholder="Search or start new chat"
            className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-gray-500"
          />
        </div>
        <Filter size={20} className="text-gray-500 cursor-pointer hover:text-wa-teal transition-colors" />
      </div>

      {/* Contacts List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {/* Message Yourself */}
        {authUser && (
          <motion.button
            whileHover={{ backgroundColor: "#f5f6f6" }}
            onClick={() => setSelectedUser(authUser)}
            className={`w-full p-4 flex items-center gap-4 transition-colors border-b border-gray-50 ${
              selectedUser?._id === authUser._id ? "bg-[#f0f2f5]" : ""
            }`}
          >
            <div className="relative">
              <img
                src={authUser.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${authUser.fullName}`}
                alt={authUser.fullName}
                className="w-12 h-12 rounded-full object-cover shadow-sm"
              />
              <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
            </div>
            <div className="flex-1 text-left min-w-0">
              <div className="flex justify-between items-center mb-0.5">
                <h3 className="font-semibold text-gray-900 truncate">You (Message Yourself)</h3>
                <span className="text-[10px] text-gray-400 font-medium uppercase">Now</span>
              </div>
              <p className="text-xs text-wa-teal font-medium truncate">
                Message yourself
              </p>
            </div>
          </motion.button>
        )}

        {users.length === 0 && (
          <div className="p-12 text-center text-gray-400 text-sm">
            <WhatsAppLogo className="w-12 h-12 mx-auto mb-4 opacity-10" />
            No other users found. Open another tab to join!
          </div>
        )}
        
        {sortedUsers.map((user, index) => {
          const isOnline = onlineUsers.includes(user._id) || !!user.isBot;
          const isSelected = selectedUser?._id === user._id;

          return (
            <motion.button
              key={user._id || `user-${index}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ backgroundColor: "#f5f6f6" }}
              onClick={() => setSelectedUser(user)}
              className={`w-full p-4 flex items-center gap-4 transition-colors border-b border-gray-50 ${
                isSelected ? "bg-[#f0f2f5]" : ""
              }`}
            >
              <div className="relative">
                <img
                  src={user.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.fullName}`}
                  alt={user.fullName}
                  className="w-12 h-12 rounded-full object-cover shadow-sm"
                />
                {isOnline && (
                  <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <h3 className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                    {user.fullName}
                    {user.isBot ? (
                      <span className="bg-blue-50 text-blue-600 text-[9px] px-2 py-0.5 rounded-full flex items-center gap-0.5 font-bold uppercase tracking-wider">
                        <Bot size={10} />
                        AI
                      </span>
                    ) : null}
                  </h3>
                  <span className="text-[10px] text-gray-400 font-medium">12:45</span>
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {isOnline ? (
                    <span className="text-wa-teal font-medium">Online</span>
                  ) : (
                    user.status
                  )}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
