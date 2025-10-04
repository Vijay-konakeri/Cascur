export const updateFavicon = () => {
  const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  // Get existing favicon link element or create one
  let faviconLink = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
  
  if (!faviconLink) {
    faviconLink = document.createElement('link');
    faviconLink.rel = 'icon';
    faviconLink.type = 'image/svg+xml';
    document.head.appendChild(faviconLink);
  }
  
  // Set favicon based on browser theme
  faviconLink.href = isDark ? '/images/Cascur_logo_light.svg' : '/images/Cascur_logo_dark.svg';
};

export const initFaviconThemeListener = () => {
  // Set initial favicon
  updateFavicon();
  
  // Listen for theme changes
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  
  // For browsers that support addEventListener on MediaQueryList
  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', updateFavicon);
  } else {
    // Fallback for older browsers
    mediaQuery.addListener(updateFavicon);
  }
  
  // Return cleanup function
  return () => {
    if (mediaQuery.removeEventListener) {
      mediaQuery.removeEventListener('change', updateFavicon);
    } else {
      mediaQuery.removeListener(updateFavicon);
    }
  };
};
