import React, { useState, useRef } from "react";
import { useChatStore } from "../store";
import { Image, Send, X, Smile, Plus } from "lucide-react";
import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import { motion, AnimatePresence } from "motion/react";

export default function MessageInput() {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { sendMessage } = useChatStore();

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) return;

    sendMessage(text.trim(), imagePreview || undefined);
    setText("");
    setImagePreview(null);
    setShowEmojiPicker(false);
  };

  const onEmojiClick = (emojiData: EmojiClickData) => {
    setText((prev) => prev + emojiData.emoji);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-3 bg-[#f0f2f5] border-t border-gray-200">
      <AnimatePresence>
        {imagePreview && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mb-3 flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm w-fit"
          >
            <div className="relative">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-24 h-24 object-cover rounded-lg border border-gray-100"
              />
              <button
                onClick={() => setImagePreview(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1.5 hover:bg-red-600 transition-colors shadow-md"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSendMessage} className="flex items-center gap-3 max-w-5xl mx-auto relative">
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-colors"
          >
            <Plus size={24} />
          </button>
          
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className={`p-2 rounded-full transition-colors ${
                showEmojiPicker ? "text-wa-teal bg-gray-200" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200"
              }`}
            >
              <Smile size={24} />
            </button>
            
            <AnimatePresence>
              {showEmojiPicker && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute bottom-14 left-0 z-50 shadow-2xl rounded-2xl overflow-hidden"
                >
                  <div className="fixed inset-0 -z-10" onClick={() => setShowEmojiPicker(false)} />
                  <EmojiPicker 
                    onEmojiClick={onEmojiClick} 
                    theme={Theme.LIGHT}
                    width={350}
                    height={400}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-colors"
          >
            <Image size={24} />
          </button>
        </div>
        
        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={fileInputRef}
          onChange={handleImageChange}
        />

        <div className="flex-1 relative">
          <input
            type="text"
            className="w-full bg-white border-none focus:ring-0 rounded-xl px-4 py-2.5 text-[15px] shadow-sm placeholder:text-gray-400"
            placeholder="Type a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          type="submit"
          className={`p-2.5 rounded-full transition-all shadow-sm ${
            text.trim() || imagePreview
              ? "bg-wa-teal text-white hover:bg-wa-dark shadow-wa-teal/20"
              : "text-gray-400 cursor-not-allowed"
          }`}
          disabled={!text.trim() && !imagePreview}
        >
          <Send size={22} />
        </motion.button>
      </form>
    </div>
  );
}
