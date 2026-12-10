import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Ensures that whenever the user navigates to a new page or route,
 * the window and content containers automatically scroll up to the top (0, 0),
 * preventing the view from remaining stuck at the footer or bottom of the page.
 */
const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    // Disable automatic browser scroll restoration on route changes if supported
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    // If an anchor hash exists (e.g., #reviews), scroll to that element
    if (hash) {
      const targetId = hash.replace('#', '');
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    const scrollToTop = () => {
      // 1. Primary window scroll to top
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant'
      });

      // 2. Document element & body scroll
      if (document.documentElement) {
        document.documentElement.scrollTop = 0;
      }
      if (document.body) {
        document.body.scrollTop = 0;
      }

      // 3. Reset any scrollable main view elements (e.g., Admin portals)
      const scrollableContainers = document.querySelectorAll('main, .overflow-y-auto');
      scrollableContainers.forEach((el) => {
        el.scrollTop = 0;
      });
    };

    // Execute immediately
    scrollToTop();

    // Execute on next animation frames/ticks to handle async DOM updates and dynamic page renders
    const frameId = requestAnimationFrame(scrollToTop);
    const timeoutId = setTimeout(scrollToTop, 60);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
    };
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
