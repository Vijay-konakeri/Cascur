import React, { useState } from 'react';
import { LogIn } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      if (window.puter && window.puter.auth) {
        await window.puter.auth.signIn();
        onLogin();
      } else {
        setError('Puter authentication not available');
      }
    } catch (err) {
      setError('Failed to sign in. Please try again.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black">
      {/* Header */}
      <header className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-light bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent">
              Cascur
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8">
        <div className="w-full max-w-sm">
          <div className="text-center space-y-8 sm:space-y-10 lg:space-y-12">
            {/* Title Section */}
            <div className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-gray-900 dark:text-white">
                  Welcome
                </h1>
                <p className="text-base sm:text-lg lg:text-xl text-gray-600 dark:text-gray-400 font-light">
                  Sign in to continue to Cascur
                </p>
              </div>
            </div>

            {/* Login Form */}
            <div className="space-y-4 sm:space-y-6">
              {/* Error Message */}
              {error && (
                <div className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/20 rounded-xl sm:rounded-2xl">
                  <p className="text-xs sm:text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              {/* Sign In Button */}
              <button
                onClick={handleLogin}
                disabled={isLoading}
                className="w-full relative group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 rounded-xl sm:rounded-2xl blur-lg opacity-70 group-hover:opacity-100 transition-opacity" />
                <div className="relative w-full flex items-center justify-center gap-2 sm:gap-3 px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl sm:rounded-2xl font-medium text-base sm:text-lg hover:from-blue-700 hover:to-blue-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span>Sign in with Puter</span>
                    </>
                  )}
                </div>
              </button>

              {/* Divider */}
              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300 dark:border-gray-800"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-3 sm:px-4 bg-white dark:bg-black text-gray-500">
                    Secure authentication
                  </span>
                </div>
              </div>

              {/* Info Text */}
              <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                <p className="leading-relaxed px-2 sm:px-0">
                  Experience the power of AI with Cascur. Get instant answers, 
                  generate creative content, and boost your productivity.
                </p>
                <div className="flex items-center justify-center gap-4 sm:gap-6 text-xs">
                  <span>Privacy-first</span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span>Secure</span>
                  <span className="text-gray-400 dark:text-gray-600">•</span>
                  <span>Fast</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-gray-500 dark:text-gray-500">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-6">
              <span>© 2024 Cascur</span>
              <a href="#" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
                Terms of Service
              </a>
            </div>
            <div>
              <span>Powered by Puter</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
