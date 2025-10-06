import React, { useState, useRef, useEffect, DragEvent } from 'react';
import { Send, Paperclip, Square, Image, X, Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';
import { FileIcon } from './FileIcon';
import { CircularProgress } from './CircularProgress';
import { FileAttachment } from '../types';

interface InputBoxProps {
  onSendMessage: (message: string, attachments?: FileAttachment[]) => void;
  onStopGeneration: () => void;
  isLoading: boolean;
  onFileUpload: (file: File) => Promise<FileAttachment>;
}

export const InputBox: React.FC<InputBoxProps> = ({ 
  onSendMessage, 
  onStopGeneration, 
  isLoading,
  onFileUpload
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previousInputRef = useRef(input);

  // Command palette state
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [commandIndex, setCommandIndex] = useState(0);
  const commands = [
    { key: 'image', label: 'image', insertText: '/image ', description: 'Generate an image (Press Esc to cancel)' }
  ];

  const isImageCommandActive = input.trimStart().startsWith('/image');

  useEffect(() => {
    previousInputRef.current = input;
  }, [input]);

  const maybeOpenCommandMenu = (textarea: HTMLTextAreaElement, newValue: string) => {
    if (isLoading || isProcessingFile || isImageCommandActive || showCommandMenu) return;
    const prevValue = previousInputRef.current;
    const selectionStart = textarea.selectionStart ?? newValue.length;
    const insertedSlash = newValue.length > prevValue.length && selectionStart > 0 && newValue[selectionStart - 1] === '/';
    if (insertedSlash) {
      setShowCommandMenu(true);
      setCommandIndex(0);
    }
  };

  const handleSubmit = (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if (isLoading) {
      onStopGeneration();
      return;
    }
    if (!input.trim() && attachments.length === 0) return;
    
    onSendMessage(input, attachments);
    setInput('');
    setAttachments([]);
  };

  // Insert text at caret (replaces a preceding "/" to avoid "//image")
  const insertAtCursor = (text: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart ?? input.length;
    const end = ta.selectionEnd ?? input.length;

    let from = start;
    let to = end;

    // If the char right before the caret is "/", replace it instead of duplicating
    if (start === end && start > 0 && input[start - 1] === '/') {
      from = start - 1;
    }

    const newValue = input.slice(0, from) + text + input.slice(to);
    setInput(newValue);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        const pos = from + text.length;
        textareaRef.current.selectionStart = pos;
        textareaRef.current.selectionEnd = pos;
        textareaRef.current.focus();
      }
    });
  };

  const selectCommand = (idx: number) => {
    const cmd = commands[idx];
    if (!cmd) return;
    insertAtCursor(cmd.insertText);
    setShowCommandMenu(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Command palette keyboard handling
    if (showCommandMenu) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCommandIndex((i) => (i + 1) % commands.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCommandIndex((i) => (i - 1 + commands.length) % commands.length);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        selectCommand(commandIndex);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowCommandMenu(false);
        return;
      }
    }

    // Handle backspace when in image mode and at the beginning
    if (e.key === 'Backspace' && isImageCommandActive) {
      const textarea = textareaRef.current;
      if (textarea && textarea.selectionStart === 0 && textarea.selectionEnd === 0) {
        // If cursor is at the beginning of the text after /image, remove the command
        e.preventDefault();
        setInput(input.slice(7)); // Remove "/image " part
        return;
      }
    }

    if (e.key === '/' && !isLoading && !isImageCommandActive) {
      e.preventDefault(); // Prevent the "/" from being typed
      setShowCommandMenu(true);
      setCommandIndex(0);
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Handle file selection from the file input
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    setIsProcessingFile(true);
    
    try {
      const attachment = await onFileUpload(file);
      setAttachments(prev => [...prev, attachment]);
    } catch (error) {
      console.error("Error uploading file:", error);
      // You could add error UI feedback here
    } finally {
      setIsProcessingFile(false);
      // Clear the input to allow selecting the same file again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  // Handle file drag events
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };
  
  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };
  
  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    
    const file = e.dataTransfer.files[0];
    setIsProcessingFile(true);
    
    try {
      const attachment = await onFileUpload(file);
      setAttachments(prev => [...prev, attachment]);
    } catch (error) {
      console.error("Error uploading file:", error);
    } finally {
      setIsProcessingFile(false);
    }
  };
  
  // Remove an attachment
  const handleRemoveAttachment = (id: string) => {
    setAttachments(prev => prev.filter(attachment => attachment.id !== id));
  };

  // Adjust textarea height as content changes
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  // Focus textarea on load and when not loading
  useEffect(() => {
    if (textareaRef.current && !isLoading && !isProcessingFile) {
      textareaRef.current.focus();
    }
  }, [isLoading, isProcessingFile]);

  // Close command menu on outside click
  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (!containerRef.current?.contains(ev.target as Node)) {
        setShowCommandMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const hasAttachments = attachments.length > 0;

  return (
    <div className="px-3 sm:px-4 py-1">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit}>
          <div
            ref={containerRef}
            className={cn(
              "relative flex flex-col gap-2 bg-gray-100 dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 p-1 focus-within:border-gray-400 dark:focus-within:border-gray-600 transition-all duration-200",
              hasAttachments ? "rounded-xl" : "rounded-full",
              isDraggingOver && "border-blue-400 dark:border-blue-500 bg-blue-50 dark:bg-blue-900/20"
            )}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {/* File upload UI */}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileSelect}
              accept=".pdf,.doc,.docx,.txt,.rtf,.ppt,.pptx,.xlsx,.xls,.csv,.zip,.rar,.json,.html,.css,.js,.ts,.jsx,.tsx"
            />
            
            {/* Attachments display */}
            {hasAttachments && (
              <div className="flex flex-wrap gap-2 px-3 py-2">
                {attachments.map(attachment => (
                  <div 
                    key={attachment.id}
                    className="flex items-center gap-2 bg-white dark:bg-gray-700 rounded-lg px-3 py-1.5 text-sm border border-gray-200 dark:border-gray-600"
                  >
                    <FileIcon 
                      fileType={attachment.type} 
                      fileName={attachment.name} 
                      size={16}
                    />
                    <span className="text-gray-700 dark:text-gray-200 truncate max-w-[140px]">
                      {attachment.name}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400 text-xs">
                      {formatFileSize(attachment.size)}
                    </span>
                    
                    {attachment.uploadProgress !== undefined && attachment.uploadProgress < 100 ? (
                      <CircularProgress progress={attachment.uploadProgress} size={20} strokeWidth={2} />
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(attachment.id)}
                        className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600"
                      >
                        <X size={14} className="text-gray-500 dark:text-gray-400" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Command palette (tooltip) */}
            {showCommandMenu && (
              <div className="absolute bottom-full left-10 mb-2 z-50">
                <div className="min-w-[160px] overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg animate-slide-up">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-gray-200 dark:border-gray-800 text-[11px] font-medium text-gray-500 dark:text-gray-400">
                    <span>Quick commands</span>
                    <button
                      type="button"
                      onClick={() => setShowCommandMenu(false)}
                      className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span className="sr-only">Close command menu</span>
                    </button>
                  </div>
                  {commands.map((cmd, idx) => (
                    <button
                      key={cmd.key}
                      type="button"
                      className={cn(
                        "w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors",
                        idx === commandIndex && "bg-gray-100 dark:bg-gray-800"
                      )}
                      onMouseEnter={() => setCommandIndex(idx)}
                      onClick={() => selectCommand(idx)}
                    >
                      <Image className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="font-medium">{cmd.label}</span>
                      <span className="ml-auto text-xs text-gray-400 dark:text-gray-500">{cmd.description}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input area with buttons */}
            <div className="flex items-end gap-2">
              {/* Attachment button */}
              <button
                type="button"
                className="self-center ml-1 p-2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 rounded-full hover:bg-white dark:hover:bg-gray-700 transition-all duration-200"
                title="Attach file"
                disabled={isLoading || isProcessingFile}
                onClick={() => fileInputRef.current?.click()}
              >
                {isProcessingFile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
              </button>

              {/* Active command label */}
              {isImageCommandActive && (
                <span className="self-center text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-md select-none">
                  /image
                </span>
              )}
              
              {/* Text input */}
              <textarea
                ref={textareaRef}
                value={isImageCommandActive ? input.slice(7) : input}
                onChange={(e) => {
                  if (isImageCommandActive) {
                    const nextValue = '/image ' + e.target.value;
                    setInput(nextValue);
                    previousInputRef.current = nextValue;
                  } else {
                    const nextValue = e.target.value;
                    maybeOpenCommandMenu(e.target, nextValue);
                    setInput(nextValue);
                    previousInputRef.current = nextValue;
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  isLoading ? "Generating response..." : 
                  isProcessingFile ? "Processing file..." :
                  isDraggingOver ? "Drop file here..." :
                  isImageCommandActive ? "Enter image description..." : 
                  hasAttachments ? "Ask questions about this file..." :
                  "Ask me anything..."
                }
                className={cn(
                  "flex-1 bg-transparent resize-none focus:outline-none placeholder-gray-400 dark:placeholder-gray-500",
                  "min-h-[36px] max-h-[120px] py-2 text-[14px] leading-relaxed text-gray-900 dark:text-gray-100",
                  "font-normal tracking-normal",
                  (isLoading || isProcessingFile) && "opacity-50"
                )}
                rows={1}
                disabled={isLoading || isProcessingFile}
              />
              
              {/* Send/Stop button */}
              <button
                type="submit"
                className={cn(
                  "self-center mr-1 p-2 rounded-full transition-all duration-200",
                  isLoading
                    ? "bg-red-500 hover:bg-red-600 text-white"
                    : (input.trim() || hasAttachments)
                    ? "bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-200"
                    : "bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                )}
                title={isLoading ? "Stop generation" : "Send message"}
              >
                {isLoading ? (
                  <Square className="w-4 h-4" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// Helper function to format file size
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};
