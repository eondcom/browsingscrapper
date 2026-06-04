import type { ScrapedTab, TabFolder, SortOption, SortOrder } from '../types';

// UUID 생성
function generateId(): string {
  return crypto.randomUUID();
}

// 폴더명 생성 (년월일시분 형식)
function generateFolderName(): { name: string; displayName: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');

  return {
    name: `${year}${month}${day}${hour}${minute}`,
    displayName: `${year}년 ${month}월 ${day}일 ${hour}:${minute}`,
  };
}

// URL이 제외 패턴에 해당하는지 확인
function isExcludedUrl(url: string, excludePatterns: string[]): boolean {
  if (excludePatterns.length === 0) return false;
  const lowerUrl = url.toLowerCase();
  return excludePatterns.some(pattern => {
    const lowerPattern = pattern.toLowerCase().trim();
    if (!lowerPattern) return false;
    return lowerUrl.includes(lowerPattern);
  });
}

// 현재 모든 탭 스크랩
export async function scrapeAllTabs(excludePatterns: string[] = [], currentWindowOnly = false): Promise<TabFolder> {
  const queryOptions: chrome.tabs.QueryInfo = currentWindowOnly ? { currentWindow: true } : {};
  const tabs = await chrome.tabs.query(queryOptions);
  const { name, displayName } = generateFolderName();
  const now = Date.now();

  const scrapedTabs: ScrapedTab[] = tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
    .filter(tab => !isExcludedUrl(tab.url!, excludePatterns))
    .map(tab => ({
      id: generateId(),
      url: tab.url!,
      title: tab.title || tab.url!,
      favicon: tab.favIconUrl,
      scrapedAt: now,
    }));

  return {
    id: generateId(),
    name,
    displayName,
    createdAt: now,
    tabs: scrapedTabs,
  };
}

// 열기 옵션 타입
export type OpenMode = 'current' | 'new_window' | 'background';

// 단일 탭 열기
export async function openTab(url: string, mode: OpenMode = 'background'): Promise<void> {
  if (mode === 'new_window') {
    await chrome.windows.create({ url, focused: true });
  } else {
    await chrome.tabs.create({ url, active: mode === 'current' });
  }
}

// 여러 탭 열기 (현재 창 백그라운드)
export async function openTabsInBackground(urls: string[]): Promise<void> {
  for (const url of urls) {
    await chrome.tabs.create({ url, active: false });
  }
}

// 여러 탭 열기 (새 창에서)
export async function openTabsInNewWindow(urls: string[]): Promise<void> {
  if (urls.length === 0) return;

  // 첫 번째 탭으로 새 창 생성
  const window = await chrome.windows.create({ url: urls[0], focused: true });

  // 나머지 탭들 추가
  if (window.id && urls.length > 1) {
    for (let i = 1; i < urls.length; i++) {
      await chrome.tabs.create({ windowId: window.id, url: urls[i], active: false });
    }
  }
}

// 폴더 내 모든 탭 열기 (레거시 호환)
export async function openAllTabsInFolder(tabs: ScrapedTab[]): Promise<void> {
  const urls = tabs.map(t => t.url);
  await openTabsInBackground(urls);
}

// 현재 탭만 가져오기 (폴더 생성 없이)
export async function getCurrentTabs(excludePatterns: string[] = []): Promise<ScrapedTab[]> {
  const tabs = await chrome.tabs.query({});
  const now = Date.now();

  return tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
    .filter(tab => !isExcludedUrl(tab.url!, excludePatterns))
    .map(tab => ({
      id: crypto.randomUUID(),
      url: tab.url!,
      title: tab.title || tab.url!,
      favicon: tab.favIconUrl,
      scrapedAt: now,
    }));
}

// 현재 브라우저 탭 정보 가져오기 (선택용, 탭ID 포함)
export async function getBrowserTabs(excludePatterns: string[] = []): Promise<Array<chrome.tabs.Tab>> {
  const tabs = await chrome.tabs.query({});
  return tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
    .filter(tab => !isExcludedUrl(tab.url!, excludePatterns));
}

// 특정 탭들만 스크랩 (선택된 탭들)
export async function scrapeSelectedTabs(tabIds: number[]): Promise<TabFolder> {
  const allTabs = await chrome.tabs.query({});
  const selectedTabs = allTabs.filter(tab => tabIds.includes(tab.id!));
  const { name, displayName } = generateFolderName();
  const now = Date.now();

  const scrapedTabs: ScrapedTab[] = selectedTabs
    .filter(tab => tab.url)
    .map(tab => ({
      id: crypto.randomUUID(),
      url: tab.url!,
      title: tab.title || tab.url!,
      favicon: tab.favIconUrl,
      scrapedAt: now,
    }));

  return {
    id: crypto.randomUUID(),
    name,
    displayName,
    createdAt: now,
    tabs: scrapedTabs,
  };
}

// 탭 닫기
export async function closeTabs(tabIds: number[]): Promise<void> {
  await chrome.tabs.remove(tabIds);
}

// URL에서 도메인 추출
function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

// 정렬 함수들
export function sortTabs(tabs: ScrapedTab[], sortBy: SortOption, order: SortOrder): ScrapedTab[] {
  const sorted = [...tabs];

  sorted.sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'url':
        comparison = getDomain(a.url).localeCompare(getDomain(b.url));
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'date':
      default:
        comparison = a.scrapedAt - b.scrapedAt;
        break;
    }

    return order === 'asc' ? comparison : -comparison;
  });

  return sorted;
}

// 폴더 정렬
export function sortFolders(folders: TabFolder[], order: SortOrder): TabFolder[] {
  const sorted = [...folders];
  sorted.sort((a, b) => {
    const comparison = a.createdAt - b.createdAt;
    return order === 'asc' ? comparison : -comparison;
  });
  return sorted;
}

// 검색 필터
export function filterTabs(tabs: ScrapedTab[], query: string): ScrapedTab[] {
  if (!query.trim()) return tabs;

  const lowerQuery = query.toLowerCase();
  return tabs.filter(
    tab =>
      tab.title.toLowerCase().includes(lowerQuery) ||
      tab.url.toLowerCase().includes(lowerQuery)
  );
}

// 폴더 내 검색
export function filterFolders(folders: TabFolder[], query: string): TabFolder[] {
  if (!query.trim()) return folders;

  const lowerQuery = query.toLowerCase();
  return folders
    .map(folder => ({
      ...folder,
      tabs: folder.tabs.filter(
        tab =>
          tab.title.toLowerCase().includes(lowerQuery) ||
          tab.url.toLowerCase().includes(lowerQuery)
      ),
    }))
    .filter(folder => folder.tabs.length > 0 || folder.displayName.toLowerCase().includes(lowerQuery));
}

// 도메인별로 탭 그룹화
export function groupTabsByDomain(tabs: ScrapedTab[]): Map<string, ScrapedTab[]> {
  const groups = new Map<string, ScrapedTab[]>();

  for (const tab of tabs) {
    const domain = getDomain(tab.url);
    if (!groups.has(domain)) {
      groups.set(domain, []);
    }
    groups.get(domain)!.push(tab);
  }

  return groups;
}

// 도메인별로 폴더 생성 (minTabs 이상인 도메인은 별도 폴더, 나머지는 기타 폴더)
export async function scrapeTabsGroupedByDomain(
  excludePatterns: string[] = [],
  currentWindowOnly = false,
  minTabs = 3
): Promise<TabFolder[]> {
  const queryOptions: chrome.tabs.QueryInfo = currentWindowOnly ? { currentWindow: true } : {};
  const tabs = await chrome.tabs.query(queryOptions);
  const { name: baseName, displayName: baseDisplayName } = generateFolderName();
  const now = Date.now();

  // 탭 스크랩
  const scrapedTabs: ScrapedTab[] = tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
    .filter(tab => !isExcludedUrl(tab.url!, excludePatterns))
    .map(tab => ({
      id: generateId(),
      url: tab.url!,
      title: tab.title || tab.url!,
      favicon: tab.favIconUrl,
      scrapedAt: now,
    }));

  // 도메인별 그룹화
  const groups = groupTabsByDomain(scrapedTabs);

  const folders: TabFolder[] = [];
  const miscTabs: ScrapedTab[] = [];

  // 그룹별로 폴더 생성
  for (const [domain, domainTabs] of groups) {
    if (domainTabs.length >= minTabs) {
      // 도메인별 폴더 생성
      folders.push({
        id: generateId(),
        name: `${baseName}_${domain}`,
        displayName: `${domain} (${domainTabs.length}개)`,
        createdAt: now,
        tabs: domainTabs,
      });
    } else {
      // 기타 폴더에 추가
      miscTabs.push(...domainTabs);
    }
  }

  // 기타 탭이 있으면 기타 폴더 생성
  if (miscTabs.length > 0) {
    folders.push({
      id: generateId(),
      name: `${baseName}_misc`,
      displayName: `${baseDisplayName} 기타 (${miscTabs.length}개)`,
      createdAt: now,
      tabs: miscTabs,
    });
  }

  // 탭 수 많은 순으로 정렬
  folders.sort((a, b) => b.tabs.length - a.tabs.length);

  return folders;
}
