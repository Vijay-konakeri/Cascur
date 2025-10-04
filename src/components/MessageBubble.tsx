import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Copy, Check, Volume2, Download, Edit2, Send, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { Message } from '../types';
import { cn } from '../utils/cn';
import { FileIcon } from './FileIcon';

interface MessageBubbleProps {
  message: Message;
  onSpeak?: (text: string) => void;
  onEditMessage?: (messageId: string, newContent: string) => void;
  isLatest?: boolean;
  isDarkMode: boolean; // Add this prop
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onSpeak, onEditMessage, isLatest, isDarkMode }) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUser = message.role === 'user';

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(textareaRef.current.value.length, textareaRef.current.value.length);
    }
  }, [isEditing]);

  useEffect(() => {
    if (textareaRef.current && isEditing) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [editContent, isEditing]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditContent(message.content);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditContent(message.content);
  };

  const handleSaveEdit = () => {
    if (onEditMessage && editContent.trim() !== message.content) {
      onEditMessage(message.id, editContent.trim());
    }
    setIsEditing(false);
  };

  const handleSpeak = () => {
    if (onSpeak) {
      onSpeak(message.content);
    }
  };

  const handleDownloadImage = async () => {
    if (!message.imageUrl) return;
    
    try {
      const response = await fetch(message.imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cascur-generated-image-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download image:', error);
    }
  };

  // Code block wrapper with gray background, language label, and copy
  const PreBlock: React.FC<React.HTMLAttributes<HTMLPreElement>> = ({ children }) => {
    const preRef = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);

    let language = '';
    const onlyChild = React.Children.toArray(children)[0] as any;
    if (onlyChild?.props?.className) {
      const m = onlyChild.props.className.match(/language-([\w-]+)/);
      language = m?.[1] || '';
    }

    const handleCopy = async () => {
      const text = preRef.current?.innerText || '';
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {}
    };

    return (
      <div className="relative my-2 w-full">
        {/* Controls */}
        <div className="absolute top-2 right-2 flex items-center gap-2 z-10">
          {language && (
            <span className="px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400">
              {language}
            </span>
          )}
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="Copy code"
            type="button"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
          </button>
        </div>

        {/* Pre with custom class to apply background despite global overrides */}
        <pre ref={preRef} className="cascur-code hljs rounded-xl p-3 sm:p-4 overflow-x-auto text-[0.95rem]">
          {children}
        </pre>
      </div>
    );
  };

  return (
    <>
      <div className={cn(
        "group relative px-2 sm:px-3 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors",
        isLatest && "animate-fade-in"
      )}>
        <div className={cn(
          "max-w-full sm:max-w-3xl mx-auto flex gap-2 sm:gap-3",
          isUser ? "flex-row-reverse" : "flex-row"
        )}>
          {/* Avatar - only for bot messages */}
          {!isUser && (
            <div className="relative flex-shrink-0 mt-0.5">
              {/* RGB rotating circle when streaming */}
              {message.isStreaming && (
                <div className="absolute inset-0 -m-1">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full animate-spin-slow">
                    <div className="w-full h-full rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-75 blur-sm"></div>
                  </div>
                </div>
              )}
              {/* Logo Avatar */}
              <div className="relative w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center bg-white dark:bg-gray-900 rounded-full p-0.5">
                <img 
                  src={isDarkMode ? "/images/Cascur_logo_light.svg" : "/images/Cascur_logo_dark.svg"}
                  alt="Cascur"
                  className="w-4 h-4 sm:w-5 sm:h-5 object-contain transition-all duration-300"
                />
              </div>
            </div>
          )}
          
          {/* Content */}
          <div className={cn(
            "flex-1 min-w-0",
            isUser ? "flex flex-col items-end" : "flex flex-col items-start"
          )}>
            {isEditing && isUser ? (
              // Edit mode
              <div className="w-full max-w-[85%] sm:max-w-[80%] space-y-3">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  <textarea
                    ref={textareaRef}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full px-4 py-3 bg-transparent resize-none focus:outline-none text-[15px] leading-relaxed text-gray-900 dark:text-gray-100 min-h-[60px] max-h-[300px]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        handleSaveEdit();
                      }
                      if (e.key === 'Escape') {
                        handleCancelEdit();
                      }
                    }}
                  />
                  <div className="flex items-center justify-end gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={handleCancelEdit}
                      className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      disabled={!editContent.trim() || editContent.trim() === message.content}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              // Normal display mode
              <div className={cn(
                "prose prose-sm dark:prose-dark max-w-none break-words",
                isUser 
                  ? "bg-blue-500 text-white rounded-2xl px-3 sm:px-4 py-2 max-w-[85%] sm:max-w-[80%]" 
                  : "w-full"
              )}>
                {/* File Attachments - show before content */}
                {message.attachments && message.attachments.length > 0 && (
                  <div className={cn(
                    "flex flex-col gap-2 mb-3",
                    isUser ? "bg-blue-600/50 p-2 rounded-lg" : "bg-gray-100 dark:bg-gray-800/70 p-2 rounded-lg"
                  )}>
                    {message.attachments.map(attachment => (
                      <div 
                        key={attachment.id}
                        className={cn(
                          "flex items-center gap-3 p-2 rounded-lg",
                          isUser 
                            ? "bg-blue-700/40 text-white" 
                            : "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        )}
                      >
                        <FileIcon 
                          fileType={attachment.type} 
                          fileName={attachment.name} 
                          size={20}
                          className={isUser ? "text-white" : undefined}
                        />
                        
                        <div className="flex-1 min-w-0">
                          <div className={cn(
                            "text-sm font-medium truncate",
                            isUser ? "text-white" : "text-gray-900 dark:text-gray-100"
                          )}>
                            {attachment.name}
                          </div>
                          <div className={cn(
                            "text-xs",
                            isUser ? "text-blue-100" : "text-gray-500 dark:text-gray-400"
                          )}>
                            {formatFileSize(attachment.size)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isUser ? (
                  <div className="text-white whitespace-pre-wrap text-[15px] leading-relaxed break-words">
                    {message.content}
                  </div>
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight as any]}
                    components={{
                    code: ({ inline, className, children, ...props }: any) => {
                      if (inline) {
                          return (
                            <code 
                              className="bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-1 py-0.5 rounded text-sm font-mono break-words"
                              {...props}
                            >
                              {children}
                            </code>
                          );
                        }
                        // For fenced blocks, let PreBlock handle layout/background/copy
                        return <code className={className} {...props}>{children}</code>;
                      },
                      pre: (props) => <PreBlock {...props} />,
                      p: ({ children }) => (
                        <p className="mb-2 last:mb-0 text-gray-900 dark:text-gray-100 leading-relaxed text-[16px] break-words">
                          {children}
                        </p>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc list-inside space-y-0.5 mb-2 text-gray-900 dark:text-gray-100 text-[16px] break-words">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal list-inside space-y-0.5 mb-2 text-gray-900 dark:text-gray-100 text-[16px] break-words">
                          {children}
                        </ol>
                      ),
                      h1: ({ children }) => (
                        <h1 className="text-lg sm:text-xl font-bold mb-2 text-gray-900 dark:text-gray-100 break-words">
                          {children}
                        </h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-base sm:text-lg font-bold mb-2 text-gray-900 dark:text-gray-100 break-words">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-sm sm:text-base font-bold mb-1 text-gray-900 dark:text-gray-100 break-words">
                          {children}
                        </h3>
                      ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                )}
                
                {/* Show skeleton loading for image generation */}
                {message.isStreaming && message.content.includes('Loading magic…✨') && (
                  <div className="mt-4">
                    <div className="w-80 h-80 bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-800 dark:via-gray-700 dark:to-gray-900 rounded-2xl overflow-hidden relative border border-gray-200/50 dark:border-gray-600/50 shadow-sm">
                      {/* Elegant shimmer effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 dark:via-gray-400/20 to-transparent animate-shimmer transform -skew-x-12" style={{ animationDuration: '2.5s' }}></div>
                      
                      {/* Content container */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8">
                        {/* Refined loading spinner */}
                        <div className="relative mb-6">
                          <div className="w-8 h-8 border-2 border-gray-300/60 dark:border-gray-500/60 rounded-full"></div>
                          <div className="absolute inset-0 w-8 h-8 border-2 border-transparent border-t-blue-500 dark:border-t-blue-400 rounded-full animate-spin" style={{ animationDuration: '1.2s' }}></div>
                        </div>
                        
                        {/* Typography section */}
                        <div className="text-center space-y-3">
                          <h3 className="text-gray-700 dark:text-gray-300 text-base font-medium tracking-tight">
                            Just A moment...
                          </h3>
                          <p className="text-gray-500 dark:text-gray-400 text-sm font-normal leading-relaxed max-w-48">
                            Your custom artwork almost ready...
                          </p>
                        </div>
                        
                        {/* Progress indicator */}
                        <div className="mt-8 w-32 h-1 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full animate-pulse" style={{ width: '60%', animationDuration: '2s' }}></div>
                        </div>
                      </div>
                      
                      {/* Subtle corner accents */}
                      <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-gray-200 dark:border-gray-600 rounded-tl-xl opacity-50"></div>
                      <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-gray-200 dark:border-gray-600 rounded-tr-xl opacity-50"></div>
                      <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-gray-200 dark:border-gray-600 rounded-bl-xl opacity-50"></div>
                      <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-gray-200 dark:border-gray-600 rounded-br-xl opacity-50"></div>
                      
                      {/* Subtle inner glow */}
                      <div className="absolute inset-2 rounded-xl bg-gradient-to-br from-white/20 via-transparent to-white/10 dark:from-gray-300/5 dark:via-transparent dark:to-gray-300/5 pointer-events-none"></div>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Edited tag - show below user messages */}
            {isUser && message.versionHistory && message.versionHistory.length > 0 && !isEditing && (
              <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 font-medium">
                edited
              </div>
            )}
            
            {message.imageUrl && (
              <div className={cn(
                "mt-2 w-full",
                isUser ? "self-end" : "self-start"
              )}>
                <img 
                  src={message.imageUrl} 
                  alt="Generated image"
                  className="max-w-full w-full sm:max-w-md h-auto rounded-lg shadow-lg"
                />
                {/* Download button below image */}
                <button
                  onClick={handleDownloadImage}
                  className="mt-3 flex items-center gap-2 px-3 py-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all duration-200"
                  title="Download image"
                >
                  <Download className="w-4 h-4" />
                  <span className="font-medium">Download here</span>
                </button>
              </div>
            )}
            
            {/* Action buttons */}
            {!message.isStreaming && !isEditing && (
              <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 sm:opacity-100 transition-opacity">
                {isUser && onEditMessage && (
                  <button
                    onClick={handleEdit}
                    className="p-1 sm:p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Edit message"
                  >
                    <Edit2 className="w-3 h-3 text-gray-500" />
                  </button>
                )}
                
                <button
                  onClick={handleCopy}
                  className="p-1 sm:p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                  title="Copy message"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-green-500" />
                  ) : (
                    <Copy className="w-3 h-3 text-gray-500" />
                  )}
                </button>
                
                {!isUser && onSpeak && (
                  <button
                    onClick={handleSpeak}
                    className="p-1 sm:p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Read aloud"
                  >
                    <Volume2 className="w-3 h-3 text-gray-500" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Version History */}
      {isUser && message.versionHistory && message.versionHistory.length > 0 && (
        <div className="max-w-full sm:max-w-3xl mx-auto px-2 sm:px-3 pb-3 mt-1">
          <button
            onClick={() => setShowVersionHistory(!showVersionHistory)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors group border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center gap-2">
              <Clock className="w-3 h-3" />
              <span>View previous versions ({message.versionHistory.length})</span>
            </div>
            {showVersionHistory ? (
              <ChevronUp className="w-3 h-3 group-hover:text-gray-700 dark:group-hover:text-gray-200" />
            ) : (
              <ChevronDown className="w-3 h-3 group-hover:text-gray-700 dark:group-hover:text-gray-200" />
            )}
          </button>
          
          {showVersionHistory && (
            <div className="mt-3 space-y-3 animate-slide-up">
              {message.versionHistory.map((version, index) => (
                <div key={index} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                  <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                        Previous version {index + 1}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="mb-3">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Original Question:</div>
                      <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                        {version.content}
                      </div>
                    </div>
                    {version.response && (
                      <div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Assistant Response:</div>
                        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 text-sm text-gray-700 dark:text-gray-300 prose prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {version.response}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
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