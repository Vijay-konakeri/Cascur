import React, { useEffect, useState } from 'react';
import { Sun, Moon, PanelLeftOpen, PanelLeftClose, ExternalLink } from 'lucide-react';
import { cn } from '../utils/cn';

interface ChatNavbarProps {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onMenuClick: () => void;
  isMobile: boolean;
  sidebarOpen: boolean;
}

export const ChatNavbar: React.FC<ChatNavbarProps> = ({ 
  isDarkMode, 
  onToggleTheme, 
  onMenuClick, 
  isMobile, 
  sidebarOpen 
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setIsScrolled(scrollTop > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={cn(
      "sticky top-0 z-30 transition-all duration-300",
      isScrolled 
        ? "bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-700/50" 
        : "bg-transparent"
    )}>
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left side - Menu button and App name */}
        <div className="flex items-center gap-3">
          {/* Menu button - always show on mobile, show on desktop when sidebar is closed */}
          {(isMobile || !sidebarOpen) && (
            <button
              onClick={onMenuClick}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-300 group"
              title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-5 h-5 text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-transform duration-300" />
              ) : (
                <PanelLeftOpen className="w-5 h-5 text-gray-600 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-gray-100 transition-transform duration-300" />
              )}
            </button>
          )}
          
          <div className="flex items-center gap-2">
            {/* <div className="w-6 h-6 flex items-center justify-center">
              <img 
                src="/images/logo.svg" 
                alt="Cascur Logo" 
                className="w-6 h-6 object-contain"
              />
            </div> */}
            <h1 className="text-xl font-bold text-gray-600 dark:text-gray-400">
              Cascur
            </h1>
          </div>
        </div>

        {/* Right side - Built by Vijay + Theme toggle */}
        <div className="flex items-center gap-3">
          {/* Built by Vijay - Desktop version */}
          <div className="hidden sm:block">
            <a
              href="https://vijaykonakeri.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 backdrop-blur-xl border border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 transition-all duration-300 hover:scale-[1.02] transform"
              title="Visit Vijay's website"
            >
              {/* Gradient background on hover */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500/0 via-purple-500/0 to-pink-500/0 group-hover:from-blue-500/5 group-hover:via-purple-500/5 group-hover:to-pink-500/5 transition-all duration-500"></div>
              
              {/* Content */}
              <div className="relative flex items-center gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-800 dark:group-hover:text-gray-200 transition-colors duration-300">
                 ☕︎ Built by Vijay
                </span>
                <ExternalLink className="w-3 h-3 text-gray-500 dark:text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-all duration-300 group-hover:scale-110 transform" />
              </div>
              
              {/* Subtle glow effect */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400/0 via-purple-400/0 to-pink-400/0 group-hover:from-blue-400/20 group-hover:via-purple-400/20 group-hover:to-pink-400/20 blur-lg transition-all duration-500 -z-10 opacity-0 group-hover:opacity-100"></div>
            </a>
          </div>

          {/* Mobile version - smaller */}
          <div className="sm:hidden">
            <a
              href="https://vijaykonakeri.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 backdrop-blur-xl border border-black/10 dark:border-white/10 transition-all duration-300 hover:scale-[1.02] transform"
              title="Visit Vijay's website"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500/0 via-purple-500/0 to-pink-500/0 group-hover:from-blue-500/5 group-hover:via-purple-500/5 group-hover:to-pink-500/5 transition-all duration-500"></div>
              
              <div className="relative flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-gray-600 dark:text-gray-400 group-hover:text-gray-800 dark:group-hover:text-gray-200 transition-colors duration-300">
                  Built by Vijay
                </span>
                <ExternalLink className="w-2.5 h-2.5 text-gray-500 dark:text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-all duration-300 group-hover:scale-110 transform" />
              </div>
            </a>
          </div>

          {/* Theme toggle */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? (
              <Sun className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            ) : (
              <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};
