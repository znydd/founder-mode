# Privacy Policy — Founder Mode

**Last updated:** December 6, 2026

Founder Mode is built to help you stay focused—not to track you.

## The Short Version
**Founder Mode does not collect, transmit, sell, or share any user data.** Everything runs 100% locally inside your browser.

## What Data Is Stored (Locally Only)
Founder Mode only stores your own settings using Chrome's built-in `chrome.storage.sync` API:
- Your custom list of blocked URL patterns
- Which short-form feed presets (YouTube Shorts, Instagram Reels, Facebook Reels) you have enabled

This data never touches any external server controlled by us—it is only used by Chrome to remember your settings and sync them across your signed-in Chrome browsers.

## How Permissions Are Used
- **Site access & navigation (`<all_urls>`, `declarativeNetRequest`, `webNavigation`):** Used strictly in real time inside your browser to check whether a page you open matches your blocklist and redirect it to the local Blocked screen. Your browsing history is never recorded, logged, or sent anywhere.
- **Scripting (`scripting`):** Used locally to hide short-form feeds (Shorts/Reels) and freeze auto-playing timeline videos on Facebook and Instagram when you enable those presets.

## Third-Party Services & Analytics
Founder Mode uses **no** analytics, **no** ads, **no** tracking scripts, **no** user accounts, and **no** external servers.

## Contact
If you have questions about this privacy policy, open an issue at:
https://github.com/znydd/founder-mode/issues
