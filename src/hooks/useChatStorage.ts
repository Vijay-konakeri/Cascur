import { useState, useCallback, useEffect } from 'react';
import { Message, Conversation } from '../types';

export interface ChatHistoryItem {
  id: string;
  title: string;
  updatedAt: Date;
  messageCount: number;
}

export const useChatStorage = () => {
  const [chatHistory, setChatHistory] = useState<ChatHistoryItem[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
  }, []);

  const loadChatHistory = useCallback(async () => {
    try {
      if (!window.puter?.kv) return;
      
      setIsLoadingHistory(true);
      const keys = await window.puter.kv.list();
      const chatKeys = keys.filter(key => key.startsWith('chat_'));
      
      const historyPromises = chatKeys.map(async (key) => {
        try {
          const chatData = await window.puter.kv.get(key);
          if (chatData) {
            const conversation: Conversation = JSON.parse(chatData);
            return {
              id: conversation.id,
              title: conversation.title,
              updatedAt: new Date(conversation.updatedAt),
              messageCount: conversation.messages.length
            };
          }
        } catch (error) {
          // Silently handle individual chat loading errors
          return null;
        }
        return null;
      });

      const history = (await Promise.all(historyPromises))
        .filter(Boolean)
        .sort((a, b) => b!.updatedAt.getTime() - a!.updatedAt.getTime());

      setChatHistory(history as ChatHistoryItem[]);
    } catch (error) {
      // Silently handle errors to avoid console spam
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  const generateChatTitle = useCallback(async (messages: Message[]): Promise<string> => {
    try {
      if (messages.length < 2) return 'New Chat';
      
      const userMessages = messages.filter(m => m.role === 'user');
      if (userMessages.length === 0) return 'New Chat';

      const firstUserMessage = userMessages[0].content;
      
      // Smart fallback title generation based on content
      const generateSmartTitle = (content: string): string => {
        const lowerContent = content.toLowerCase();
        
        // Programming related
        if (lowerContent.includes('code') || lowerContent.includes('function') || 
            lowerContent.includes('programming') || lowerContent.includes('javascript') ||
            lowerContent.includes('python') || lowerContent.includes('java')) {
          return 'Programming Help';
        }
        
        // Image generation
        if (lowerContent.startsWith('/image') || lowerContent.includes('generate') && lowerContent.includes('image')) {
          return 'Image Creation';
        }
        
        // Questions
        if (lowerContent.includes('what') || lowerContent.includes('how') || 
            lowerContent.includes('why') || lowerContent.includes('?')) {
          // Extract key topic from question
          const words = content.split(' ').filter(word => 
            word.length > 3 && 
            !['what', 'how', 'why', 'when', 'where', 'can', 'you', 'the', 'and', 'but', 'for'].includes(word.toLowerCase())
          ).slice(0, 2);
          
          if (words.length > 0) {
            return words.join(' ').slice(0, 20);
          }
        }
        
        // General conversation
        if (lowerContent.includes('hello') || lowerContent.includes('hi') || 
            lowerContent.includes('hey')) {
          return 'General Chat';
        }
        
        // Name introduction
        if (lowerContent.includes('my name is') || lowerContent.includes("i'm ")) {
          return 'Introduction';
        }
        
        // Default: use first few meaningful words
        const meaningfulWords = content.split(' ')
          .filter(word => word.length > 2 && !/^[!@#$%^&*(),.?":{}|<>]/.test(word))
          .slice(0, 3);
        
        if (meaningfulWords.length > 0) {
          return meaningfulWords.join(' ').slice(0, 20);
        }
        
        return 'Chat';
      };

      // Try AI generation first
      if (window.puter?.ai?.chat) {
        try {
          // Take first 2 user messages for better context
          const context = userMessages.slice(0, 2)
            .map(m => m.content)
            .join(' ');

          const prompt = `Generate a short, descriptive title (3-4 words max, under 20 characters) for a chat conversation that starts with: "${context}". 

Examples of good titles:
- "JavaScript Tutorial"
- "Recipe Help" 
- "Travel Planning"
- "Math Problem"
- "Programming Question"

Only respond with the title, nothing else:`;

          const response = await window.puter.ai.chat(prompt, { 
            model: 'claude-sonnet-4', 
            stream: false 
          });

          let title = '';
          
          // Handle different response formats
          if (typeof response === 'string') {
            title = response;
          } else if (response?.message?.content) {
            title = response.message.content;
          } else if (response?.content) {
            title = response.content;
          } else if (response?.text) {
            title = response.text;
          }

          // Clean and validate the title
          if (title && typeof title === 'string') {
            title = title.trim()
              .replace(/^["']|["']$/g, '') // Remove quotes
              .replace(/\n/g, ' ') // Replace newlines with spaces
              .replace(/\s+/g, ' ') // Normalize spaces
              .slice(0, 20); // Limit length
            
            if (title.length > 3) {
              return title;
            }
          }
        } catch (aiError) {
          // Silently fall back to smart title generation
        }
      }

      // Fallback to smart title generation
      return generateSmartTitle(firstUserMessage);
      
    } catch (error) {
      // Ultimate fallback
      return 'New Chat';
    }
  }, []);

  const saveChat = useCallback(async (chatId: string, messages: Message[], title?: string) => {
    try {
      if (!window.puter?.kv || messages.length === 0) return;
      
      setIsLoading(true);
      
      let chatTitle = title;
      
      // Only generate title if not provided and we have enough messages
      if (!chatTitle && messages.length >= 2) {
        chatTitle = await generateChatTitle(messages);
      }
      
      const conversation: Conversation = {
        id: chatId,
        title: chatTitle || 'New Chat',
        messages: messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        })),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await window.puter.kv.set(`chat_${chatId}`, JSON.stringify(conversation));
      
      // Update history
      const historyItem: ChatHistoryItem = {
        id: chatId,
        title: conversation.title,
        updatedAt: conversation.updatedAt,
        messageCount: messages.length
      };

      setChatHistory(prev => {
        const filtered = prev.filter(item => item.id !== chatId);
        return [historyItem, ...filtered].sort((a, b) => 
          b.updatedAt.getTime() - a.updatedAt.getTime()
        );
      });
      
    } catch (error) {
      // Silently handle save errors
    } finally {
      setIsLoading(false);
    }
  }, [generateChatTitle]);

  const loadChat = useCallback(async (chatId: string): Promise<Message[]> => {
    try {
      if (!window.puter?.kv) return [];
      
      const chatData = await window.puter.kv.get(`chat_${chatId}`);
      if (chatData) {
        const conversation: Conversation = JSON.parse(chatData);
        return conversation.messages.map(msg => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (error) {
      // Silently handle load errors
    }
    return [];
  }, []);

  const deleteChat = useCallback(async (chatId: string) => {
    try {
      if (!window.puter?.kv) return;
      
      await window.puter.kv.del(`chat_${chatId}`);
      setChatHistory(prev => prev.filter(item => item.id !== chatId));
      
      if (currentChatId === chatId) {
        setCurrentChatId(null);
      }
    } catch (error) {
      // Silently handle delete errors
    }
  }, [currentChatId]);

  const renameChat = useCallback(async (chatId: string, newTitle: string) => {
    try {
      if (!window.puter?.kv) return;
      
      const chatData = await window.puter.kv.get(`chat_${chatId}`);
      if (chatData) {
        const conversation: Conversation = JSON.parse(chatData);
        conversation.title = newTitle;
        conversation.updatedAt = new Date();
        
        await window.puter.kv.set(`chat_${chatId}`, JSON.stringify(conversation));
        
        setChatHistory(prev => prev.map(item => 
          item.id === chatId 
            ? { ...item, title: newTitle, updatedAt: conversation.updatedAt }
            : item
        ));
      }
    } catch (error) {
      // Silently handle rename errors
    }
  }, []);

  const createNewChat = useCallback((): string => {
    const newChatId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    setCurrentChatId(newChatId);
    return newChatId;
  }, []);

  return {
    chatHistory,
    currentChatId,
    isLoading,
    isLoadingHistory,
    setCurrentChatId,
    saveChat,
    loadChat,
    deleteChat,
    renameChat,
    createNewChat,
    loadChatHistory
  };
};
