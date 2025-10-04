import React, { useEffect, useRef } from 'react';
import { MessageBubble } from './MessageBubble';
import { Message } from '../types';

interface ChatAreaProps {
  messages: Message[];
  onSpeak?: (text: string) => void;
  onEditMessage?: (messageId: string, newContent: string) => void;
  isDarkMode: boolean;
}

export const ChatArea: React.FC<ChatAreaProps> = ({ messages, onSpeak, onEditMessage, isDarkMode }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (!hasMessages) {
    return (
      <div className="w-full h-full overflow-y-auto overflow-x-hidden scrollbar-thin chat-content">
        <div className="min-h-full flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8">
          <div className="w-full max-w-4xl text-center space-y-12 animate-fade-in">
            {/* Cascur Logo/Badge */}
            <div className="flex justify-center">
              <div className="relative group">
                <div className="relative inline-flex items-center gap-3 px-5 py-2.5 rounded-full">
                  <img 
                    src={isDarkMode ? "/images/Cascur_logo_light.svg" : "/images/Cascur_logo_dark.svg"} 
                    alt="Cascur Logo" 
                    className="w-12 h-12 object-contain transition-all duration-300" 
                  />
                </div>
              </div>
            </div>

            {/* Main Welcome Text with Apple-style Typography */}
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-semibold text-gray-800 dark:text-gray-100 leading-[1.1] tracking-[-0.03em] transition-all duration-700">
                Hi, Good to <br className="sm:hidden" /><span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent animate-gradient-shift bg-gradient">See you!</span>
              </h1>
              
              <p className="text-xl sm:text-2xl lg:text-3xl text-gray-600 dark:text-gray-400 font-light leading-relaxed tracking-[-0.01em] max-w-2xl mx-auto">
               What would you like to do?
              </p>
              <span className="text-xl sm:text-2xl lg:text-3xl text-gray-600 dark:text-gray-400 font-light leading-relaxed tracking-[-0.01em] max-w-2xl mx-auto">────୨ৎ────</span>
            </div>

            {/* Elegant Tip Section */}
            <div className="relative mt-16">
              <div className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-500 bg-gray-50/50 dark:bg-gray-800/50 px-4 py-2.5 rounded-full backdrop-blur-sm border border-gray-200/30 dark:border-gray-700/30">
                <span className="font-medium">Pro tip</span>
                <span className="text-gray-400 dark:text-gray-600">·</span>
                <span>Press</span>
                <kbd className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-medium text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 rounded border border-gray-300 dark:border-gray-700 shadow-sm">
                  /
                </kbd>
                <span>to generate 🏞️ images</span>
              </div>
            </div>

            {/* Subtle decorative elements */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/5 rounded-full blur-3xl"></div>
              <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-400/5 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto overflow-x-hidden scrollbar-thin chat-content">
      <div className="min-h-full">
        {messages.map((message, index) => (
          <MessageBubble
            key={message.id}
            message={message}
            onSpeak={onSpeak}
            onEditMessage={onEditMessage}
            isLatest={index === messages.length - 1}
            isDarkMode={isDarkMode}
          />
        ))}
        <div ref={scrollRef} className="h-4" />
      </div>
    </div>
  );
};
