import React, { useEffect, useRef } from 'react';
import { Message } from './Message';
import { Message as MessageType } from '../types';

interface ChatProps {
  messages: MessageType[];
  onSpeak: (text: string) => void;
}

export const Chat: React.FC<ChatProps> = ({ messages, onSpeak }) => {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 scrollbar-thin">
      <div className="min-h-full">
        {messages.map((message) => (
          <Message
            key={message.id}
            message={message}
            onSpeak={onSpeak}
          />
        ))}
        <div ref={chatEndRef} />
      </div>
    </div>
  );
};
