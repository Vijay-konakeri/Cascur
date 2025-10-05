import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { InputBox } from './components/InputBox';
import { ChatNavbar } from './components/ChatNavbar';
import { Login } from './components/Login';
import { useChat } from './hooks/useChat';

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

  useEffect(() => {
    const updateAppHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${window.innerHeight}px`);
    };
    updateAppHeight();
    window.addEventListener('resize', updateAppHeight);
    window.addEventListener('orientationchange', updateAppHeight);
    return () => {
      window.removeEventListener('resize', updateAppHeight);
      window.removeEventListener('orientationchange', updateAppHeight);
    };
  }, []);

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
    <div
      className="flex bg-white dark:bg-gray-900 overflow-hidden"
      style={{ height: 'var(--app-height)' }}
    >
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
      
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-gray-900 relative overflow-hidden">
        {/* Chat Navbar */}
        <ChatNavbar 
          isDarkMode={isDarkMode}
          onToggleTheme={toggleTheme}
          onMenuClick={toggleSidebar}
          isMobile={isMobile}
          sidebarOpen={sidebarOpen}
        />
        
        <ChatArea 
          messages={messages}
          onSpeak={speakMessage}
          onEditMessage={editMessage}
          isDarkMode={isDarkMode}
        />
        
        <InputBox 
          onSendMessage={sendMessage}
          onStopGeneration={stopGeneration}
          isLoading={isLoading}
          onFileUpload={uploadFile} // Pass file upload function
        />
      </div>
    </div>
  );
};

export default App;
