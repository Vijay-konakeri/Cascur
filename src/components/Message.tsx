import React from 'react';
import { Volume2, User, Bot } from 'lucide-react';
import { Message as MessageType } from '../types';
import { cn } from '../utils/cn';

interface MessageProps {
  message: MessageType;
  onSpeak: (text: string) => void;
}

export const Message: React.FC<MessageProps> = ({ message, onSpeak }) => {
  const isUser = message.role === 'user';
  
  return (
    <div className={cn(
      "flex gap-3 max-w-4xl mx-auto px-6 py-4",
      isUser ? "flex-row-reverse" : "flex-row"
    )}>
      <div className={cn(
        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
        isUser ? "bg-primary-500" : "bg-gray-100"
      )}>
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-gray-600" />
        )}
      </div>
      
      <div className={cn(
        "flex-1 min-w-0",
        isUser ? "text-right" : "text-left"
      )}>
        <div className={cn(
          "inline-block max-w-[80%] rounded-2xl px-4 py-3 relative group",
          isUser 
            ? "bg-primary-500 text-white" 
            : "bg-gray-100 text-gray-900"
        )}>
          <div className="whitespace-pre-wrap break-words">
            {message.content}
            {message.isStreaming && (
              <span className="inline-block w-2 h-5 bg-current ml-1 animate-pulse" />
            )}
          </div>
          
          {message.imageUrl && (
            <img 
              src={message.imageUrl} 
              alt="Generated image"
              className="mt-3 max-w-full rounded-lg"
            />
          )}
          
          {!isUser && message.content && !message.isStreaming && (
            <button
              onClick={() => onSpeak(message.content)}
              className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-gray-200 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-gray-50"
              title="Speak message"
            >
              <Volume2 className="w-3 h-3 text-gray-600" />
            </button>
          )}
        </div>
        
        <div className={cn(
          "text-xs text-gray-500 mt-1",
          isUser ? "text-right" : "text-left"
        )}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};
