// Background service worker for Browser Scraper
// Manifest V3에서는 Service Worker가 필요할 때만 실행되므로
// 현재는 기본 구조만 유지합니다.

chrome.runtime.onInstalled.addListener(() => {
  console.log('Browser Scraper extension installed');
});

// 필요시 메시지 핸들링 추가
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'PING') {
    sendResponse({ status: 'PONG' });
  }
  return true;
});
