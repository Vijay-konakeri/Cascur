import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { InputBox } from './components/InputBox';
import { ChatNavbar } from './components/ChatNavbar';
import { Login } from './components/Login';
import { useChat } from './hooks/useChat';
import { cn } from './utils/cn';

const App: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  
  const {
    messages,
    isLoading,
    sendMessage,
    editMessage,
    stopGeneration,
    speakMessage,
    clearMemory,
    uploadFile, // New file upload function
    // Chat storage
    chatHistory,
    currentChatId,
    isLoadingHistory,
    loadChatMessages,
    startNewChat,
    deleteChat,
    renameChat,
  } = useChat();

  // Check authentication status on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      if (window.puter && window.puter.auth) {
        const signedIn = await window.puter.auth.isSignedIn();
        setIsAuthenticated(signedIn);
      } else {
        // If Puter is not available, allow access (for development)
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthenticated(false);
    } finally {
      setIsCheckingAuth(false);
    }
  };

  const handleLogin = () => {
    checkAuthStatus();
  };

  const handleLogout = async () => {
    try {
      if (window.puter && window.puter.auth) {
        await window.puter.auth.signOut();
      }
      setIsAuthenticated(false);
      setSidebarOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleChatSelect = async (chatId: string) => {
    if (chatId !== currentChatId) {
      await loadChatMessages(chatId);
    }
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const handleNewChat = () => {
    startNewChat();
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      const wasFirstLoad = !isInitialized;
      
      setIsMobile(mobile);
      
      // On first load, show sidebar for desktop only
      if (wasFirstLoad) {
        setSidebarOpen(!mobile);
        setIsInitialized(true);
      }
      // When switching from mobile to desktop, open sidebar
      else if (!mobile && isMobile && !sidebarOpen) {
        setSidebarOpen(true);
      }
      // When switching from desktop to mobile, close sidebar
      else if (mobile && !isMobile && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [isInitialized, sidebarOpen, isMobile]);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  const handleClearMemory = () => {
    if (window.confirm('Are you sure you want to clear all conversation memory? This action cannot be undone.')) {
      clearMemory();
    }
  };

  // Show loading state while checking auth
  if (isCheckingAuth) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  // Show main chat interface if authenticated
  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-white dark:bg-gray-900">
      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        isMobile={isMobile}
        onToggle={toggleSidebar}
        onLogout={handleLogout}
        onClearMemory={handleClearMemory}
        chatHistory={chatHistory}
        currentChatId={currentChatId}
        onChatSelect={handleChatSelect}
        onNewChat={handleNewChat}
        onDeleteChat={deleteChat}
        onRenameChat={renameChat}
        isLoadingHistory={isLoadingHistory}
        isDarkMode={isDarkMode}
      />
      
      {/* Main content - exact positioning */}
      <div className={cn(
        "bg-white dark:bg-gray-900 overflow-hidden",
        isMobile 
          ? "fixed inset-0 w-full h-full" 
          : "fixed top-0 bottom-0 right-0 left-72 lg:left-0 flex-1"
      )}>
        {/* Chat Navbar - fixed at top with exact height */}
        <div className="absolute top-0 left-0 right-0 h-14 z-10 bg-white dark:bg-gray-900 border-b border-gray-200/50 dark:border-gray-700/50">
          <ChatNavbar 
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
            onMenuClick={toggleSidebar}
            isMobile={isMobile}
            sidebarOpen={sidebarOpen}
          />
        </div>
        
        {/* Chat Area - exact positioning between navbar and input */}
        <div className="absolute top-14 left-0 right-0 bottom-20 overflow-hidden">
          <ChatArea 
            messages={messages}
            onSpeak={speakMessage}
            onEditMessage={editMessage}
            isDarkMode={isDarkMode}
          />
        </div>
        
        {/* Input Box - fixed at bottom with exact height */}
        <div className="absolute bottom-0 left-0 right-0 h-20 z-10 bg-white dark:bg-gray-900 border-t border-gray-200/50 dark:border-gray-700/50">
          <InputBox 
            onSendMessage={sendMessage}
            onStopGeneration={stopGeneration}
            isLoading={isLoading}
            onFileUpload={uploadFile}
          />
        </div>
      </div>
    </div>
  );
};

export default App;
