/**
 * TAVARDT | Lightweight GDPR, UK GDPR & PECR Cookie Consent Manager (Consent Mode v2)
 * https://tools.tavardt.com/uk/consent-mode-v2-checker/
 */

(function (root) {
  'use strict';

  const DEFAULT_STORAGE_KEY = 'tavardt_consent_preferences';
  const DEFAULT_PRIVACY_URL = '/privacy/';

  function resolveConfig(doc) {
    const globalCfg = (typeof window !== 'undefined' && window.TAVARDT_CONSENT_CONFIG) || {};
    const currentScript = doc && doc.currentScript;
    return {
      storageKey: globalCfg.storageKey || (currentScript && currentScript.getAttribute('data-storage-key')) || DEFAULT_STORAGE_KEY,
      privacyUrl: globalCfg.privacyUrl || (currentScript && currentScript.getAttribute('data-privacy-url')) || DEFAULT_PRIVACY_URL,
      bannerTitle: globalCfg.bannerTitle || 'Privacy and Cookie Governance',
      acceptLabel: globalCfg.acceptLabel || 'Accept All',
      rejectLabel: globalCfg.rejectLabel || 'Reject All',
    };
  }

  function buildConsentPayload(analytics, marketing) {
    return {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
    };
  }

  function ensureGtag(win) {
    win.dataLayer = win.dataLayer || [];
    if (typeof win.gtag !== 'function') {
      win.gtag = function () {
        win.dataLayer.push(arguments);
      };
    }
    return win.gtag;
  }

  function getSavedConsent(storage, storageKey) {
    try {
      const data = storage.getItem(storageKey);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  function applyDefaultConsent(win, saved) {
    const gtag = ensureGtag(win);
    if (saved) {
      gtag('consent', 'default', {
        ...buildConsentPayload(!!saved.analytics, !!saved.marketing),
        wait_for_update: 500,
      });
    } else {
      gtag('consent', 'default', {
        ...buildConsentPayload(false, false),
        wait_for_update: 500,
      });
    }
  }

  function saveConsent(win, doc, cfg, analytics, marketing) {
    const record = {
      analytics: !!analytics,
      marketing: !!marketing,
      timestamp: new Date().toISOString(),
      version: '1.1',
    };
    try {
      win.localStorage.setItem(cfg.storageKey, JSON.stringify(record));
    } catch {}

    const gtag = ensureGtag(win);
    gtag('consent', 'update', buildConsentPayload(record.analytics, record.marketing));

    const banner = doc.getElementById('tavardt-consent-banner');
    if (banner) banner.remove();
    return record;
  }

  function renderBanner(win, doc, cfg) {
    if (doc.getElementById('tavardt-consent-banner') || !doc.body) return;

    const banner = doc.createElement('div');
    banner.id = 'tavardt-consent-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Privacy and Cookie Consent Preferences');
    banner.style.cssText = 'position:fixed;bottom:20px;left:20px;right:20px;max-width:540px;margin:0 auto;background:#0a0a0f;color:#e2e8f0;border:1px solid rgba(255,255,255,0.15);border-radius:16px;padding:24px;box-shadow:0 20px 40px rgba(0,0,0,0.6);z-index:999999;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.5;';

    const safePrivacyUrl = String(cfg.privacyUrl || DEFAULT_PRIVACY_URL).replace(/"/g, '&quot;');
    banner.innerHTML = `
      <div style="margin-bottom:16px;">
        <strong style="display:block;font-size:16px;margin-bottom:6px;color:#ffffff;">${cfg.bannerTitle}</strong>
        <p style="margin:0;color:#94a3b8;font-size:13px;">We use essential cookies to ensure core functionality. With your permission, analytical and marketing cookies help us improve performance. Learn more in our <a href="${safePrivacyUrl}" style="color:#a78bfa;text-decoration:underline;">Privacy Policy</a>.</p>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
        <button id="tavardt-btn-reject" type="button" style="background:transparent;border:1px solid rgba(255,255,255,0.2);color:#cbd5e1;padding:8px 16px;border-radius:8px;cursor:pointer;font-weight:600;font-size:13px;">${cfg.rejectLabel}</button>
        <button id="tavardt-btn-accept" type="button" style="background:#5b3cf5;border:none;color:#ffffff;padding:8px 18px;border-radius:8px;cursor:pointer;font-weight:600;font-size:13px;">${cfg.acceptLabel}</button>
      </div>
    `;

    doc.body.appendChild(banner);
    doc.getElementById('tavardt-btn-accept')?.addEventListener('click', () => saveConsent(win, doc, cfg, true, true));
    doc.getElementById('tavardt-btn-reject')?.addEventListener('click', () => saveConsent(win, doc, cfg, false, false));
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const cfg = resolveConfig(document);
    const saved = getSavedConsent(window.localStorage, cfg.storageKey);
    applyDefaultConsent(window, saved);

    if (!saved) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => renderBanner(window, document, cfg));
      } else {
        renderBanner(window, document, cfg);
      }
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildConsentPayload, applyDefaultConsent, saveConsent, getSavedConsent, resolveConfig };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
