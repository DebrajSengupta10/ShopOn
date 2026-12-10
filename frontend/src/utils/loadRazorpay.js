/**
 * Dynamically loads or verifies the official Razorpay Checkout SDK script
 * @returns {Promise<boolean>} Resolves true when loaded, false if loading failed
 */
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector('script[src*="checkout.razorpay.com"]');
    if (existingScript) {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      // Fallback timeout in case event already fired
      setTimeout(() => {
        resolve(typeof window !== 'undefined' && !!window.Razorpay);
      }, 800);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error('[Razorpay] Failed to load checkout script from Razorpay CDN');
      resolve(false);
    };
    document.body.appendChild(script);
  });
};
