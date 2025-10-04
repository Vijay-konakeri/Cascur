import { useState, useCallback, useRef } from 'react';
import { Message, ChatSettings, FileAttachment } from '../types';
import { useMemory } from './useMemory';
import { useChatStorage } from './useChatStorage';
import { fileProcessor } from '../utils/fileProcessor';

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState<ChatSettings>({
    model: 'claude-sonnet-4',
    streaming: true,
  });
  const [uploadingFile, setUploadingFile] = useState<FileAttachment | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const currentStreamRef = useRef<any>(null);
  const { memory, addToMemory, getContext, clearMemory, getConversationQuestions } = useMemory();
  const chatStorage = useChatStorage();

  // Auto-save chat when messages change
  const autoSaveChat = useCallback(async (updatedMessages: Message[]) => {
    try {
      if (updatedMessages.length > 0 && chatStorage.currentChatId) {
        await chatStorage.saveChat(chatStorage.currentChatId, updatedMessages);
      }
    } catch (error) {
      // Silently handle auto-save errors to prevent console spam
    }
  }, [chatStorage]);

  const addMessage = useCallback((message: Omit<Message, 'id' | 'timestamp'>) => {
    const newMessage: Message = {
      ...message,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
    };
    
    setMessages(prev => {
      const updated = [...prev, newMessage];
      // Auto-save after state update
      setTimeout(() => autoSaveChat(updated), 100);
      return updated;
    });
    
    // Add to memory system
    addToMemory(newMessage);
    
    return newMessage.id;
  }, [addToMemory, autoSaveChat]);

  const updateMessage = useCallback((id: string, updates: Partial<Message>) => {
    setMessages(prev => {
      const updated = prev.map(msg => 
        msg.id === id ? { ...msg, ...updates } : msg
      );
      // Auto-save after state update
      setTimeout(() => autoSaveChat(updated), 100);
      return updated;
    });
  }, [autoSaveChat]);

  const loadChatMessages = useCallback(async (chatId: string) => {
    try {
      const loadedMessages = await chatStorage.loadChat(chatId);
      setMessages(loadedMessages);
      chatStorage.setCurrentChatId(chatId);
      
      // Add loaded messages to memory for context
      loadedMessages.forEach(msg => {
        try {
          addToMemory(msg);
        } catch (memoryError) {
          // Silently handle memory errors
        }
      });
    } catch (error) {
      // Silently handle loading errors
    }
  }, [chatStorage, addToMemory]);

  const startNewChat = useCallback(() => {
    const newChatId = chatStorage.createNewChat();
    setMessages([]);
    clearMemory(); // Clear memory for new chat
    return newChatId;
  }, [chatStorage, clearMemory]);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (currentStreamRef.current) {
      currentStreamRef.current = null;
    }
    setIsLoading(false);
  }, []);

  // Upload and process file
  const uploadFile = useCallback(async (file: File): Promise<FileAttachment> => {
    try {
      const newAttachment: FileAttachment = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploadProgress: 0
      };
      
      setUploadingFile(newAttachment);
      
      // Process file with progress updates
      const processedAttachment = await fileProcessor.processFile(
        file,
        (progress) => {
          setUploadingFile(prev => prev && prev.id === newAttachment.id 
            ? { ...prev, uploadProgress: progress } 
            : prev
          );
        }
      );
      
      setUploadingFile(null);
      return processedAttachment;
    } catch (error) {
      console.error("File upload error:", error);
      setUploadingFile(null);
      throw error;
    }
  }, []);

  // Send message with optional file attachments
  const sendMessage = useCallback(async (content: string, attachments: FileAttachment[] = []) => {
    if ((!content.trim() && attachments.length === 0) || isLoading) return;

    // Create new chat if none exists
    if (!chatStorage.currentChatId) {
      startNewChat();
    }

    // Add the user message with attachments
    addMessage({ 
      content: content || "I've uploaded a file to analyze.", 
      role: 'user',
      attachments: attachments.length > 0 ? [...attachments] : undefined
    });

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();

    setIsLoading(true);

    try {
      const isImageCommand = content.startsWith('/image ');
      const hasFileAttachments = attachments.length > 0;
      
      if (isImageCommand) {
        const imagePrompt = content.slice(7).trim();
        if (!imagePrompt) {
          addMessage({ 
            content: 'Please provide a prompt after the /image command.\n\nExample: `/image a beautiful landscape with mountains`', 
            role: 'assistant' 
          });
          setIsLoading(false);
          return;
        }

        const assistantId = addMessage({ 
          content: `Loading magic…✨`, 
          role: 'assistant',
          isStreaming: true
        });

        try {
          const img = await window.puter.ai.txt2img(imagePrompt, { 
            model: 'gpt-image-1', 
            quality: 'low' 
          });
          
          // Check if generation was stopped
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Image generation was stopped.',
              isStreaming: false
            });
            return;
          }
          
          updateMessage(assistantId, {
            content: `Here's your generated image:`,
            imageUrl: img.src,
            isStreaming: false
          });
        } catch (imgError) {
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Image generation was stopped.',
              isStreaming: false
            });
          } else {
            updateMessage(assistantId, {
              content: `❌ Sorry, I couldn't generate the image. Please try again.\n\nError: ${imgError instanceof Error ? imgError.message : 'Unknown error'}`,
              isStreaming: false
            });
          }
        }
      } else {
        // Handle regular chat or file analysis
        const assistantId = addMessage({ 
          content: hasFileAttachments ? 'Analyzing your document...' : 'Just a sec…', 
          role: 'assistant',
          isStreaming: settings.streaming 
        });

        try {
          if (window.puter && window.puter.ai && window.puter.ai.chat) {
            // Get conversation context
            const context = getContext();
            
            // Prepare message for AI
            let promptWithContext = content;
            let messageContent = [];
            
            // Add context as text
            if (context) {
              messageContent.push({
                type: 'text',
                text: `${context}\n\n`
              });
            }
            
            // Add file attachments if present
            if (hasFileAttachments) {
              for (const attachment of attachments) {
                if (attachment.puterPath) {
                  messageContent.push({
                    type: 'file',
                    puter_path: attachment.puterPath
                  });
                }
              }
              
              // Add user's question about the file
              const userQuery = content.trim() || "Please analyze this document and provide a summary of its key points.";
              messageContent.push({
                type: 'text',
                text: userQuery
              });
            } else {
              // Regular text message
              messageContent.push({
                type: 'text',
                text: content
              });
            }

            if (settings.streaming) {
              // Format the AI request
              const messages = [{
                role: 'user',
                content: messageContent
              }];
              
              const respIter = await window.puter.ai.chat(
                messages,
                { model: settings.model, stream: true }
              );
              
              currentStreamRef.current = respIter;
              let fullContent = '';
              
              for await (const part of respIter) {
                // Check if generation was stopped
                if (abortControllerRef.current?.signal.aborted) {
                  updateMessage(assistantId, {
                    content: fullContent || 'Response generation was stopped.',
                    isStreaming: false
                  });
                  return;
                }
                
                const chunk = part?.text ?? '';
                fullContent += chunk;
                updateMessage(assistantId, { content: fullContent });
              }
              updateMessage(assistantId, { isStreaming: false });
              
              // Add assistant response to memory
              addToMemory({ 
                content: fullContent, 
                role: 'assistant', 
                id: assistantId, 
                timestamp: new Date() 
              });
            } else {
              const resp = await window.puter.ai.chat(promptWithContext, { 
                model: settings.model, 
                stream: false 
              });
              
              // Check if generation was stopped
              if (abortControllerRef.current?.signal.aborted) {
                updateMessage(assistantId, {
                  content: 'Response generation was stopped.',
                  isStreaming: false
                });
                return;
              }
              
              const responseContent = resp?.message?.content ?? String(resp);
              updateMessage(assistantId, { content: responseContent, isStreaming: false });
              
              // Add assistant response to memory
              addToMemory({ content: responseContent, role: 'assistant', id: assistantId, timestamp: new Date() });
            }
          } else {
            // Fallback responses with context awareness
            const userName = memory.userProfile.get('name');
            const questions = getConversationQuestions();
            
            let response = "Hello! I'm Cascur, your AI assistant.";
            
            // Check for specific queries that need memory
            const lowerContent = content.toLowerCase();
            
            if (lowerContent.includes('what is my name') || lowerContent.includes("what's my name")) {
              if (userName) {
                response = `Your name is ${userName}. Is there anything else I can help you with?`;
              } else {
                response = "I don't know your name yet. You haven't told me. Would you like to share your name with me?";
              }
            } else if (lowerContent.includes('previous') && (lowerContent.includes('conversation') || lowerContent.includes('question'))) {
              if (questions.length > 0) {
                response = `Looking back at our conversation, ${userName ? userName : 'you'}, here's what we've discussed:\n\n`;
                questions.forEach((q, i) => {
                  response += `${i + 1}. ${q}\n`;
                });
                response += `\nIs there anything specific from these topics you'd like to revisit?`;
              } else {
                response = "We haven't had any previous conversations yet. This appears to be the start of our chat!";
              }
            } else if (lowerContent.includes('hello') || lowerContent.includes('hi')) {
              if (userName) {
                response = `Hello ${userName}! 👋 How are you doing today? Is there anything I can help you with?`;
              } else {
                response = "Hello! 👋 I'm Cascur, your AI assistant. I'm excited to help you today! Whether you need assistance with coding, creative writing, problem-solving, or just want to have an interesting conversation, I'm here for you. What would you like to explore?";
              }
            } else {
              // Default personalized response
              if (userName) {
                response = `I understand, ${userName}. Let me help you with that.`;
              }
            }
            
            // Simulate typing delay with abort check
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(resolve, 1500);
              abortControllerRef.current?.signal.addEventListener('abort', () => {
                clearTimeout(timeout);
                reject(new Error('Generation stopped'));
              });
            });
            
            if (abortControllerRef.current?.signal.aborted) {
              updateMessage(assistantId, {
                content: 'Response generation was stopped.',
                isStreaming: false
              });
              return;
            }
            
            updateMessage(assistantId, { content: response, isStreaming: false });
            
            // Add assistant response to memory
            addToMemory({ content: response, role: 'assistant', id: assistantId, timestamp: new Date() });
          }
        } catch (chatError) {
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Response generation was stopped.',
              isStreaming: false
            });
          } else {
            updateMessage(assistantId, {
              content: `I apologize, but I encountered an error while processing your request. Please try again.\n\n**Error:** ${chatError instanceof Error ? chatError.message : 'Unknown error'}`,
              isStreaming: false
            });
          }
        }
      }
    } catch (error) {
      if (!abortControllerRef.current?.signal.aborted) {
        addMessage({ 
          content: `❌ **Error:** ${error instanceof Error ? error.message : 'An unexpected error occurred'}`, 
          role: 'assistant' 
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
      currentStreamRef.current = null;
    }
  }, [addMessage, updateMessage, isLoading, settings, getContext, memory.userProfile, addToMemory, getConversationQuestions, messages, chatStorage, startNewChat]);

  const editMessage = useCallback(async (messageId: string, newContent: string) => {
    // Find the message index
    const messageIndex = messages.findIndex(msg => msg.id === messageId);
    if (messageIndex === -1) return;

    const originalMessage = messages[messageIndex];
    if (originalMessage.role !== 'user') return;

    // Find the assistant's response to this message
    const assistantResponseIndex = messages.findIndex((msg, idx) => 
      idx > messageIndex && msg.role === 'assistant' && !msg.parentMessageId
    );

    let responseContent = '';
    if (assistantResponseIndex !== -1) {
      responseContent = messages[assistantResponseIndex].content;
    }

    // Create version history entry with the current content (only if content actually changed)
    if (originalMessage.content === newContent) {
      return; // No change, don't do anything
    }

    const newVersionHistory = [
      ...(originalMessage.versionHistory || []),
      {
        content: originalMessage.content,
        timestamp: originalMessage.timestamp,
        response: responseContent
      }
    ];

    // Update the message with new content and version history
    const updatedMessage: Message = {
      ...originalMessage,
      content: newContent,
      versionHistory: newVersionHistory
    };

    // Remove all messages after the edited one (including assistant responses)
    const messagesBeforeEdit = messages.slice(0, messageIndex);
    
    // Set the messages to only include those before edit + the updated message
    const updatedMessages = [...messagesBeforeEdit, updatedMessage];
    setMessages(updatedMessages);
    
    // Auto-save the updated messages
    setTimeout(() => autoSaveChat(updatedMessages), 100);

    // Now send the new message (this will add assistant response)
    setIsLoading(true);
    
    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      const isImageCommand = newContent.startsWith('/image ');
      
      if (isImageCommand) {
        const imagePrompt = newContent.slice(7).trim();
        if (!imagePrompt) {
          addMessage({ 
            content: 'Please provide a prompt after the /image command.\n\nExample: `/image a beautiful landscape with mountains`', 
            role: 'assistant' 
          });
          setIsLoading(false);
          return;
        }

        const assistantId = addMessage({ 
          content: `Loading magic…✨`, 
          role: 'assistant',
          isStreaming: true
        });

        try {
          const img = await window.puter.ai.txt2img(imagePrompt, { 
            model: 'gpt-image-1', 
            quality: 'low' 
          });
          
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Image generation was stopped.',
              isStreaming: false
            });
            return;
          }
          
          updateMessage(assistantId, {
            content: `Here's your generated image:`,
            imageUrl: img.src,
            isStreaming: false
          });
        } catch (imgError) {
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Image generation was stopped.',
              isStreaming: false
            });
          } else {
            updateMessage(assistantId, {
              content: `❌ Sorry, I couldn't generate the image. Please try again.\n\nError: ${imgError instanceof Error ? imgError.message : 'Unknown error'}`,
              isStreaming: false
            });
          }
        }
      } else {
        // Handle regular chat or file analysis
        const assistantId = addMessage({ 
          content: 'Just a sec…', 
          role: 'assistant',
          isStreaming: settings.streaming 
        });

        try {
          if (window.puter && window.puter.ai && window.puter.ai.chat) {
            // Get conversation context
            const context = getContext();
            
            // Prepare message for AI
            let messageContent = [];
            
            // Add context as text
            if (context) {
              messageContent.push({
                type: 'text',
                text: `${context}\n\n`
              });
            }
            
            // Add file attachments if present
            if (abortControllerRef.current?.signal.aborted) {
              updateMessage(assistantId, {
                content: 'Response generation was stopped.',
                isStreaming: false
              });
              return;
            }
            
            // Fix: Create a placeholder for response variable
            let response = "I understand. Let me help you with that."; 

            // Fix: Update how we interact with the AI chat API
            try {
              // Properly handle the chat API with correct types
              const aiResponse = await window.puter.ai.chat(
                newContent, 
                { model: settings.model, stream: false }
              );
              
              // Fix: Extract the response content from AI response
              if (typeof aiResponse === 'string') {
                response = aiResponse;
              } else if (aiResponse?.message?.content) {
                response = aiResponse.message.content;
              } else if (aiResponse?.content) {
                response = aiResponse.content;
              } else if (aiResponse?.text) {
                response = aiResponse.text;
              } else {
                response = "I understand. Let me help you with that.";
              }

              updateMessage(assistantId, { content: response, isStreaming: false });
            } catch (aiError) {
              console.error("AI Chat error:", aiError);
              response = "I apologize, but I encountered an error. Please try again.";
              updateMessage(assistantId, { content: response, isStreaming: false });
            }
            
            // Add assistant response to memory
            addToMemory({ content: response, role: 'assistant', id: assistantId, timestamp: new Date() });
          }
        } catch (chatError) {
          if (abortControllerRef.current?.signal.aborted) {
            updateMessage(assistantId, {
              content: 'Response generation was stopped.',
              isStreaming: false
            });
          } else {
            updateMessage(assistantId, {
              content: `I apologize, but I encountered an error while processing your request. Please try again.\n\n**Error:** ${chatError instanceof Error ? chatError.message : 'Unknown error'}`,
              isStreaming: false
            });
          }
        }
      }
    } catch (error) {
      if (!abortControllerRef.current?.signal.aborted) {
        addMessage({ 
          content: `❌ **Error:** ${error instanceof Error ? error.message : 'An unexpected error occurred'}`, 
          role: 'assistant' 
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
      currentStreamRef.current = null;
    }
  }, [messages, addMessage, updateMessage, settings, addToMemory, getContext, memory.userProfile, autoSaveChat]);

  const speakMessage = useCallback(async (text: string) => {
    try {
      if (window.puter && window.puter.ai && window.puter.ai.txt2speech) {
        const audio = await window.puter.ai.txt2speech(text, {
          language: 'en-US',
          voice: 'Joanna',
          engine: 'standard'
        });
        audio.play();
      } else {
        // Fallback to browser speech synthesis
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.9;
          utterance.pitch = 1;
          utterance.volume = 0.8;
          speechSynthesis.speak(utterance);
        }
      }
    } catch (error) {
      console.error('TTS error:', error);
    }
  }, []);

  return {
    messages,
    settings,
    setSettings,
    sendMessage,
    editMessage,
    stopGeneration,
    speakMessage,
    clearMemory,
    uploadFile,
    uploadingFile,
    // Chat storage methods
    ...chatStorage,
    loadChatMessages,
    startNewChat,
    isLoading,
  };
};
