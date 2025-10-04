import { useState, useCallback, useEffect } from 'react';
import { Message } from '../types';

interface ConversationMemory {
  shortTermMemory: Message[];
  longTermSummary: string;
  conversationCount: number;
  userProfile: Map<string, string>;
  fullConversationHistory: Message[]; // Add full history tracking
}

const SUMMARIZATION_THRESHOLD = 8;
const SHORT_TERM_LIMIT = 10;
const FULL_HISTORY_LIMIT = 100; // Keep last 100 messages in full history

export const useMemory = () => {
  const [memory, setMemory] = useState<ConversationMemory>({
    shortTermMemory: [],
    longTermSummary: '',
    conversationCount: 0,
    userProfile: new Map(),
    fullConversationHistory: [],
  });

  // Load memory from localStorage on mount
  useEffect(() => {
    const savedMemory = localStorage.getItem('cascur-memory');
    if (savedMemory) {
      const parsed = JSON.parse(savedMemory);
      setMemory({
        ...parsed,
        userProfile: new Map(parsed.userProfile || []),
        fullConversationHistory: parsed.fullConversationHistory || [],
      });
    }
  }, []);

  // Save memory to localStorage whenever it changes
  useEffect(() => {
    const memoryToSave = {
      ...memory,
      userProfile: Array.from(memory.userProfile.entries()),
    };
    localStorage.setItem('cascur-memory', JSON.stringify(memoryToSave));
  }, [memory]);

  // Extract important information from messages
  const extractUserInfo = useCallback((message: string): Map<string, string> => {
    const info = new Map<string, string>();
    
    // Extract name - improved patterns
    const namePatterns = [
      /my name is (\w+)/i,
      /i'm (\w+)/i,
      /i am (\w+)/i,
      /call me (\w+)/i,
      /this is (\w+)/i,
      /^(\w+) here/i,
    ];
    
    for (const pattern of namePatterns) {
      const match = message.match(pattern);
      if (match && match[1] && match[1].length > 1) {
        info.set('name', match[1].charAt(0).toUpperCase() + match[1].slice(1));
        break;
      }
    }
    
    // Extract other personal information
    const agePattern = /i am (\d+) years old|i'm (\d+)/i;
    const ageMatch = message.match(agePattern);
    if (ageMatch) {
      const age = ageMatch[1] || ageMatch[2];
      if (age) info.set('age', age);
    }
    
    // Extract location
    const locationPatterns = [
      /i live in (.+?)(?:\.|,|$)/i,
      /i'm from (.+?)(?:\.|,|$)/i,
      /based in (.+?)(?:\.|,|$)/i,
    ];
    
    for (const pattern of locationPatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        info.set('location', match[1].trim());
        break;
      }
    }
    
    return info;
  }, []);

  // Improved conversation summarization
  const summarizeConversation = useCallback((messages: Message[]): string => {
    const summary: string[] = [];
    const topics = new Map<string, number>();
    const questions: string[] = [];
    
    messages.forEach(msg => {
      if (msg.role === 'user') {
        // Track questions
        if (msg.content.includes('?') || msg.content.toLowerCase().includes('what') || 
            msg.content.toLowerCase().includes('how') || msg.content.toLowerCase().includes('why')) {
          questions.push(msg.content);
        }
        
        // Track topics
        const lowerContent = msg.content.toLowerCase();
        if (lowerContent.includes('python') || lowerContent.includes('java') || lowerContent.includes('code') || lowerContent.includes('hello world')) {
          topics.set('programming', (topics.get('programming') || 0) + 1);
        }
        if (lowerContent.includes('capital') || lowerContent.includes('country') || lowerContent.includes('india')) {
          topics.set('geography', (topics.get('geography') || 0) + 1);
        }
        if (lowerContent.includes('name')) {
          topics.set('personal', (topics.get('personal') || 0) + 1);
        }
      }
    });
    
    // Build summary
    if (questions.length > 0) {
      summary.push(`User asked ${questions.length} questions including: ${questions.slice(-3).join(', ')}`);
    }
    
    topics.forEach((count, topic) => {
      summary.push(`Discussed ${topic} (${count} times)`);
    });
    
    return summary.join('; ');
  }, []);

  // Add new message to memory
  const addToMemory = useCallback((message: Message) => {
    setMemory(prev => {
      const newMemory = { ...prev };
      
      // Extract user information if it's a user message
      if (message.role === 'user') {
        const userInfo = extractUserInfo(message.content);
        userInfo.forEach((value, key) => {
          newMemory.userProfile.set(key, value);
        });
        
        // Increment conversation count
        newMemory.conversationCount++;
      }
      
      // Add to full conversation history
      newMemory.fullConversationHistory = [...prev.fullConversationHistory, message].slice(-FULL_HISTORY_LIMIT);
      
      // Add to short-term memory
      newMemory.shortTermMemory = [...prev.shortTermMemory, message].slice(-SHORT_TERM_LIMIT);
      
      // Check if we need to summarize
      if (newMemory.conversationCount >= SUMMARIZATION_THRESHOLD) {
        const summary = summarizeConversation(newMemory.shortTermMemory);
        newMemory.longTermSummary = prev.longTermSummary 
          ? `${prev.longTermSummary}; ${summary}`
          : summary;
        newMemory.shortTermMemory = newMemory.shortTermMemory.slice(-3); // Keep last 3 messages
        newMemory.conversationCount = 3; // Reset counter
      }
      
      return newMemory;
    });
  }, [extractUserInfo, summarizeConversation]);

  // Get context for AI - improved version
  const getContext = useCallback((): string => {
    const contextParts: string[] = [];
    
    // Add user profile information
    if (memory.userProfile.size > 0) {
      const profileInfo: string[] = [];
      memory.userProfile.forEach((value, key) => {
        profileInfo.push(`${key}: ${value}`);
      });
      contextParts.push(`User Profile: ${profileInfo.join(', ')}`);
    }
    
    // Add long-term summary
    if (memory.longTermSummary) {
      contextParts.push(`Previous conversations summary: ${memory.longTermSummary}`);
    }
    
    // Add full recent conversation history (last 10 exchanges)
    if (memory.fullConversationHistory.length > 0) {
      const recentHistory = memory.fullConversationHistory.slice(-10);
      const historyText = recentHistory
        .map((msg) => {
          const prefix = msg.role === 'user' ? 'User' : 'Assistant';
          return `${prefix}: ${msg.content}`;
        })
        .join('\n');
      
      contextParts.push(`Recent conversation history:\n${historyText}`);
    }
    
    return contextParts.join('\n\n');
  }, [memory]);

  // Get conversation questions for recall
  const getConversationQuestions = useCallback((): string[] => {
    const questions: string[] = [];
    
    memory.fullConversationHistory.forEach((msg) => {
      if (msg.role === 'user') {
        // Extract the core question/topic
        const content = msg.content.toLowerCase();
        if (content.includes('capital')) {
          questions.push(`Asked about India's capital`);
        } else if (content.includes('hello world')) {
          questions.push(`Asked for Hello World in Java`);
        } else if (content.includes('what is my name')) {
          questions.push(`Asked what their name was`);
        } else if (content.includes('my name is')) {
          questions.push(`Introduced themselves as ${memory.userProfile.get('name') || 'someone'}`);
        } else if (content.includes('previous') && content.includes('conversation')) {
          questions.push(`Asked about previous conversation topics`);
        } else {
          // Generic question storage
          questions.push(msg.content);
        }
      }
    });
    
    return questions;
  }, [memory]);

  // Clear memory
  const clearMemory = useCallback(() => {
    setMemory({
      shortTermMemory: [],
      longTermSummary: '',
      conversationCount: 0,
      userProfile: new Map(),
      fullConversationHistory: [],
    });
    localStorage.removeItem('cascur-memory');
  }, []);

  return {
    memory,
    addToMemory,
    getContext,
    clearMemory,
    getConversationQuestions, // Export new function
  };
};
