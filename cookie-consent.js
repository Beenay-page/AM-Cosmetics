// Cookie Consent Banner Functionality

// Create the banner HTML
function createCookieBanner() {
  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.innerHTML = `
    <div class="cookie-banner-content">
      <p>This site uses cookies to remember your login and improve your shopping experience.</p>
      <div class="cookie-banner-buttons">
        <button id="accept-cookies" class="cookie-btn accept-btn">Accept</button>
        <button id="reject-cookies" class="cookie-btn reject-btn">Reject</button>
      </div>
    </div>
  `;

  // Add CSS styles
  const style = document.createElement('style');
  style.textContent = `
    #cookie-banner {
      position: fixed;
      bottom: 20px;
      right: 20px;
      max-width: 320px;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      z-index: 10000;
      padding: 15px;
      transform: translateY(100%);
      transition: transform 0.3s ease-in-out;
    }

    #cookie-banner.show {
      transform: translateY(0);
    }

    .cookie-banner-content {
      display: block;
    }

    .cookie-banner-content p {
      margin: 0 0 10px 0;
      color: #333;
      font-size: 14px;
      line-height: 1.4;
    }

    .cookie-banner-buttons {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }

    .cookie-btn {
      padding: 8px 16px;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      min-width: 80px;
    }

    .accept-btn {
      background: linear-gradient(135deg, #e84393, #ffb3d9);
      color: white;
    }

    .accept-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(232, 67, 147, 0.3);
    }

    .reject-btn {
      background: #f8f9fa;
      color: #666;
      border: 1px solid #ddd;
    }

    .reject-btn:hover {
      background: #e9ecef;
      border-color: #adb5bd;
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(banner);

  return banner;
}

// Check if consent cookie exists
function hasCookieConsent() {
  const cookies = document.cookie.split(';');
  for (let cookie of cookies) {
    const [name] = cookie.trim().split('=');
    if (name === 'cookieConsent') {
      return true;
    }
  }
  return false;
}

// Set consent cookie
function setCookieConsent(value) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 365);
  document.cookie = `cookieConsent=${value}; expires=${expiryDate.toUTCString()}; path=/; SameSite=Lax`;
}

// Show banner
function showCookieBanner() {
  const banner = document.getElementById('cookie-banner');
  if (banner) {
    banner.classList.add('show');
  }
}

// Hide banner
function hideCookieBanner() {
  const banner = document.getElementById('cookie-banner');
  if (banner) {
    banner.classList.remove('show');
    setTimeout(() => {
      banner.remove();
    }, 300);
  }
}

// Handle accept button click
function handleAccept() {
  setCookieConsent('accepted');
  hideCookieBanner();
}

// Handle reject button click
function handleReject() {
  setCookieConsent('rejected');
  hideCookieBanner();
}

// Initialize cookie consent banner
function initCookieConsentBanner() {
  // Check if user has already made a choice
  if (hasCookieConsent()) {
    return; // Don't show banner
  }

  // Create and show banner
  const banner = createCookieBanner();

  // Add event listeners
  const acceptBtn = document.getElementById('accept-cookies');
  const rejectBtn = document.getElementById('reject-cookies');

  if (acceptBtn) {
    acceptBtn.addEventListener('click', handleAccept);
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', handleReject);
  }

  // Show banner with a slight delay for better UX
  setTimeout(() => {
    showCookieBanner();
  }, 1000);
}

// Export the function
export { initCookieConsentBanner };
