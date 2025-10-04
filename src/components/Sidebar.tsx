import React, { useState, useRef, useEffect } from 'react';
import { Edit3, Trash2, ChevronLeft, LogOut, Settings, User, MoreVertical, Brain, Plus, Check, X, Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';
import { ChatHistoryItem } from '../hooks/useChatStorage';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
  onToggle: () => void;
  onLogout: () => void;
  onClearMemory?: () => void;
  chatHistory: ChatHistoryItem[];
  currentChatId: string | null;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onRenameChat: (chatId: string, newTitle: string) => void;
  isLoadingHistory?: boolean;
  isDarkMode: boolean; // Add this prop
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  onClose, 
  isMobile,
  onLogout,
  onClearMemory,
  chatHistory,
  currentChatId,
  onChatSelect,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  isLoadingHistory = false,
  isDarkMode // Add this prop
}) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [userName, setUserName] = useState('User');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [showChatMenu, setShowChatMenu] = useState<string | null>(null);
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<{ id: string; title: string } | null>(null);
  
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const chatMenuRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Get user info on mount
  useEffect(() => {
    const getUserInfo = async () => {
      try {
        if (window.puter && window.puter.auth) {
          const user = await window.puter.auth.getUser();
          setUserName(user.username || 'User');
        }
      } catch (error) {
        console.error('Error getting user info:', error);
      }
    };
    getUserInfo();
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (chatMenuRef.current && !chatMenuRef.current.contains(event.target as Node)) {
        setShowChatMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus edit input when editing starts
  useEffect(() => {
    if (editingChatId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingChatId]);

  const handleStartEdit = (chatId: string, currentTitle: string) => {
    setEditingChatId(chatId);
    setEditingTitle(currentTitle);
    setShowChatMenu(null);
  };

  const handleSaveEdit = () => {
    if (editingChatId && editingTitle.trim()) {
      onRenameChat(editingChatId, editingTitle.trim());
    }
    setEditingChatId(null);
    setEditingTitle('');
  };

  const handleCancelEdit = () => {
    setEditingChatId(null);
    setEditingTitle('');
  };

  const handleDeleteClick = (chatId: string, chatTitle: string) => {
    setChatToDelete({ id: chatId, title: chatTitle });
    setShowDeleteModal(true);
    setShowChatMenu(null);
  };

  const handleConfirmDelete = async () => {
    if (chatToDelete) {
      setDeletingChatId(chatToDelete.id);
      try {
        await onDeleteChat(chatToDelete.id);
      } finally {
        setDeletingChatId(null);
        setShowDeleteModal(false);
        setChatToDelete(null);
      }
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setChatToDelete(null);
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && isMobile && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity duration-300"
          onClick={onClose}
          style={{ WebkitBackdropFilter: 'blur(4px)' }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-sm w-full mx-4 overflow-hidden animate-slide-up">
            {/* Header */}
            <div className="px-6 pt-6 pb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 text-center">
                Delete Chat
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-2 leading-relaxed">
                Are you sure you want to delete "{chatToDelete?.title}"? This action cannot be undone.
              </p>
            </div>
            
            {/* Actions */}
            <div className="flex flex-col gap-0 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleConfirmDelete}
                disabled={deletingChatId === chatToDelete?.id}
                className="w-full px-6 py-4 text-red-600 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors border-b border-gray-200 dark:border-gray-700 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {deletingChatId === chatToDelete?.id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete</span>
                )}
              </button>
              <button
                onClick={handleCancelDelete}
                disabled={deletingChatId === chatToDelete?.id}
                className="w-full px-6 py-4 text-blue-600 dark:text-blue-400 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Sidebar */}
      <div className={cn(
        "bg-gray-50 dark:bg-gray-950 border-r border-gray-200/80 dark:border-gray-800 z-50 flex flex-col",
        "transition-all duration-300 ease-in-out",
        // Mobile: fixed positioning, slide from left
        isMobile ? [
          "fixed top-0 left-0 h-full w-72",
          isOpen ? "translate-x-0" : "-translate-x-full"
        ] : [
          // Desktop: relative positioning, width changes
          "relative h-full",
          isOpen ? "w-72" : "w-0 border-r-0 overflow-hidden"
        ]
      )}>
        {/* Brand Header */}
        <div className="px-5 pt-6 pb-6">
          <div className="flex items-center justify-between">
            <img 
              src={isDarkMode ? "/images/Cascur_logo_light.svg" : "/images/Cascur_logo_dark.svg"}
              alt="Logo" 
              className="h-8 w-auto object-contain transition-all duration-300"
            />
            <button
              onClick={onClose}
              className="p-1.5 -mr-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition-all duration-200 group"
              title="Close sidebar"
            >
              <ChevronLeft className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-200 transition-colors" />
            </button>
          </div>
        </div>

        {/* New Chat Button */}
        <div className="px-3 pb-4">
          <button 
            onClick={onNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-750 hover:from-gray-50 hover:to-gray-100 dark:hover:from-gray-750 dark:hover:to-gray-700 text-gray-700 dark:text-gray-200 rounded-xl transition-all duration-200 group font-medium text-sm border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-lg hover:scale-[1.02] transform"
          >
            <div className="p-1.5 bg-gray-100 dark:bg-gray-700 rounded-lg transition-all group-hover:scale-110 group-hover:bg-gray-400 dark:group-hover:bg-gray-600 duration-200">
              <Plus className="w-3 h-3" />
            </div>
            <span>New Chat</span>
          </button>
        </div>

        {/* Chat History Section */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="px-5 py-2 flex items-center justify-between">
            <h2 className="text-xs font-medium text-gray-500 dark:text-gray-500 uppercase tracking-wider">
              Chats
            </h2>
            {isLoadingHistory && (
              <Loader2 className="w-3 h-3 text-gray-400 animate-spin" />
            )}
          </div>
          
          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5 scrollbar-thin">
            {isLoadingHistory ? (
              <div className="p-4 text-center">
                <Loader2 className="w-5 h-5 text-gray-400 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading chats...</p>
              </div>
            ) : chatHistory.length === 0 ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                No conversations yet. Start a new chat!
              </div>
            ) : (
              chatHistory.map((chat) => (
                <div
                  key={chat.id}
                  className={cn(
                    "group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 relative",
                    currentChatId === chat.id 
                      ? "bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800" 
                      : "hover:bg-gray-200/70 dark:hover:bg-gray-800/70",
                    deletingChatId === chat.id && "opacity-50 pointer-events-none"
                  )}
                  onClick={() => !deletingChatId && onChatSelect(chat.id)}
                >
                  {/* Chat Info */}
                  <div className="flex-1 min-w-0">
                    {editingChatId === chat.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          ref={editInputRef}
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          className="flex-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit();
                            if (e.key === 'Escape') handleCancelEdit();
                          }}
                          onBlur={handleSaveEdit}
                        />
                        <button onClick={handleSaveEdit} className="p-1 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/20 rounded">
                          <Check className="w-3 h-3" />
                        </button>
                        <button onClick={handleCancelEdit} className="p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20 rounded">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm font-normal text-gray-700 dark:text-gray-300 truncate">
                          {chat.title}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Loading spinner for deleting chat */}
                  {deletingChatId === chat.id ? (
                    <div className="flex-shrink-0 p-1">
                      <Loader2 className="w-3 h-3 text-gray-400 animate-spin" />
                    </div>
                  ) : (
                    /* Chat Options Menu - moved to right side */
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowChatMenu(showChatMenu === chat.id ? null : chat.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-gray-300 dark:hover:bg-gray-700 transition-all duration-200 flex-shrink-0"
                    >
                      <MoreVertical className="w-3 h-3 text-gray-600 dark:text-gray-400" />
                    </button>
                  )}

                  {/* Dropdown Menu */}
                  {showChatMenu === chat.id && (
                    <div 
                      ref={chatMenuRef}
                      className="absolute right-0 top-full mt-1 z-50 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden animate-slide-up min-w-[120px]"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(chat.id, chat.title);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Rename</span>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(chat.id, chat.title);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
        
        {/* Profile Section */}
        <div className="border-t border-gray-200/80 dark:border-gray-800 p-1">
          <div className="relative" ref={profileMenuRef}>
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-200/70 dark:hover:bg-gray-800/70 rounded-xl transition-all duration-200"
            >
              {/* Profile Picture */}
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-gray-500 to-gray-600 flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-white" />
              </div>
              
              {/* User Info */}
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {userName}
                </p>  
              </div>
              
              {/* More Options Icon */}
              <MoreVertical className="w-4 h-4 text-gray-400 dark:text-gray-500" />
            </button>

            {/* Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden animate-slide-up">
                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      // Handle settings click
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </button>
                  
                  {onClearMemory && (
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        onClearMemory();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <Brain className="w-4 h-4" />
                      <span>Clear Memory</span>
                    </button>
                  )}
                  
                  <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" />
                  
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};