import { writable, derived } from 'svelte/store';
import type { TabFolder, UserSettings, SortOption, SortOrder } from '../types';
import { getFolders, addFolder, updateFolder, deleteFolder, deleteTab, getSettings, saveSettings, syncFolderReplace, syncFolderMerge, getAllData, saveAllData } from '../utils/storage';
import { scrapeAllTabs, filterFolders, sortFolders, getCurrentTabs, getBrowserTabs, scrapeSelectedTabs, closeTabs, scrapeTabsGroupedByDomain } from '../utils/tabs';
import { get } from 'svelte/store';

// 폴더 목록 스토어
export const folders = writable<TabFolder[]>([]);

// 설정 스토어
export const settings = writable<UserSettings>({
  sortBy: 'date',
  sortOrder: 'desc',
  excludePatterns: [],
  domainMappings: [],
});

// 검색어 스토어
export const searchQuery = writable('');

// 로딩 상태 스토어
export const isLoading = writable(false);

// 열기 모달 상태
export const openModalState = writable<{
  isOpen: boolean;
  tabs: import('../types').ScrapedTab[];
  singleTab: import('../types').ScrapedTab | null;
}>({
  isOpen: false,
  tabs: [],
  singleTab: null,
});

// 열기 모달 열기 (여러 탭)
export function showOpenModal(tabs: import('../types').ScrapedTab[]) {
  openModalState.set({ isOpen: true, tabs, singleTab: null });
}

// 열기 모달 열기 (단일 탭)
export function showOpenModalSingle(tab: import('../types').ScrapedTab) {
  openModalState.set({ isOpen: true, tabs: [], singleTab: tab });
}

// 열기 모달 닫기
export function closeOpenModal() {
  openModalState.set({ isOpen: false, tabs: [], singleTab: null });
}

// 필터링된 폴더 목록 (검색 + 정렬 적용)
export const filteredFolders = derived(
  [folders, searchQuery, settings],
  ([$folders, $searchQuery, $settings]) => {
    let result = filterFolders($folders, $searchQuery);
    result = sortFolders(result, $settings.sortOrder);
    return result;
  }
);

// 초기 데이터 로드
export async function loadFolders(): Promise<void> {
  isLoading.set(true);
  try {
    const [loadedFolders, loadedSettings] = await Promise.all([
      getFolders(),
      getSettings(),
    ]);
    folders.set(loadedFolders);
    settings.set(loadedSettings);
  } finally {
    isLoading.set(false);
  }
}

// 현재 탭 스크랩 (모든 창 또는 현재 창만)
export async function scrapeCurrentTabs(currentWindowOnly = false): Promise<number> {
  isLoading.set(true);
  try {
    const currentSettings = get(settings);
    const newFolder = await scrapeAllTabs(currentSettings.excludePatterns, currentWindowOnly);
    await addFolder(newFolder);
    folders.update(current => [newFolder, ...current]);
    return newFolder.tabs.length;
  } finally {
    isLoading.set(false);
  }
}

// 도메인별 그룹화 저장
export async function scrapeTabsGrouped(currentWindowOnly = false, minTabs = 3): Promise<{ folderCount: number; tabCount: number }> {
  isLoading.set(true);
  try {
    const currentSettings = get(settings);
    const newFolders = await scrapeTabsGroupedByDomain(currentSettings.excludePatterns, currentWindowOnly, minTabs);

    // 모든 폴더 저장
    for (const folder of newFolders) {
      await addFolder(folder);
    }

    folders.update(current => [...newFolders, ...current]);

    const tabCount = newFolders.reduce((sum, f) => sum + f.tabs.length, 0);
    return { folderCount: newFolders.length, tabCount };
  } finally {
    isLoading.set(false);
  }
}

// 폴더 이름 변경
export async function renameFolderAction(folderId: string, newDisplayName: string): Promise<void> {
  await updateFolder(folderId, { displayName: newDisplayName });
  folders.update(current =>
    current.map(f =>
      f.id === folderId ? { ...f, displayName: newDisplayName } : f
    )
  );
}

// 폴더 삭제
export async function deleteFolderAction(folderId: string): Promise<void> {
  await deleteFolder(folderId);
  folders.update(current => current.filter(f => f.id !== folderId));
}

// 탭 삭제
export async function deleteTabAction(folderId: string, tabId: string): Promise<void> {
  await deleteTab(folderId, tabId);
  folders.update(current =>
    current
      .map(f =>
        f.id === folderId
          ? { ...f, tabs: f.tabs.filter(t => t.id !== tabId) }
          : f
      )
      .filter(f => f.tabs.length > 0)
  );
}

// 탭을 다른 폴더로 이동
export async function moveTabToFolder(sourceFolderId: string, targetFolderId: string, tabId: string): Promise<void> {
  if (sourceFolderId === targetFolderId) return;

  const data = await getAllData();
  const sourceFolder = data.folders.find(f => f.id === sourceFolderId);
  const targetFolder = data.folders.find(f => f.id === targetFolderId);

  if (!sourceFolder || !targetFolder) return;

  const tabIndex = sourceFolder.tabs.findIndex(t => t.id === tabId);
  if (tabIndex === -1) return;

  const [tab] = sourceFolder.tabs.splice(tabIndex, 1);
  targetFolder.tabs.push(tab);

  // 원본 폴더가 비었으면 삭제
  if (sourceFolder.tabs.length === 0) {
    data.folders = data.folders.filter(f => f.id !== sourceFolderId);
  }

  await saveAllData(data);
  folders.set(data.folders);
}

// 정렬 옵션 변경
export async function updateSortOption(sortBy: SortOption): Promise<void> {
  settings.update(current => {
    const newSettings = { ...current, sortBy };
    saveSettings(newSettings);
    return newSettings;
  });
}

// 정렬 순서 변경
export async function toggleSortOrder(): Promise<void> {
  settings.update(current => {
    const newOrder: SortOrder = current.sortOrder === 'asc' ? 'desc' : 'asc';
    const newSettings = { ...current, sortOrder: newOrder };
    saveSettings(newSettings);
    return newSettings;
  });
}

// 폴더 동기화 (교체)
export async function syncFolderReplaceAction(folderId: string): Promise<number> {
  const currentSettings = get(settings);
  const currentTabs = await getCurrentTabs(currentSettings.excludePatterns);
  await syncFolderReplace(folderId, currentTabs);
  folders.update(current =>
    current.map(f =>
      f.id === folderId ? { ...f, tabs: currentTabs } : f
    )
  );
  return currentTabs.length;
}

// 폴더 동기화 (추가/병합)
export async function syncFolderMergeAction(folderId: string): Promise<number> {
  const currentSettings = get(settings);
  const currentTabs = await getCurrentTabs(currentSettings.excludePatterns);
  await syncFolderMerge(folderId, currentTabs);

  let addedCount = 0;
  folders.update(current =>
    current.map(f => {
      if (f.id === folderId) {
        const existingUrls = new Set(f.tabs.map(t => t.url));
        const uniqueNewTabs = currentTabs.filter(t => !existingUrls.has(t.url));
        addedCount = uniqueNewTabs.length;
        return { ...f, tabs: [...f.tabs, ...uniqueNewTabs] };
      }
      return f;
    })
  );
  return addedCount;
}

// 제외 패턴 업데이트
export async function updateExcludePatterns(patterns: string[]): Promise<void> {
  settings.update(current => {
    const newSettings = { ...current, excludePatterns: patterns };
    saveSettings(newSettings);
    return newSettings;
  });
}

// 전체 데이터 내보내기
export async function exportAllData(): Promise<string> {
  const data = await getAllData();
  return JSON.stringify(data, null, 2);
}

// 전체 데이터 가져오기
export async function importAllData(jsonString: string): Promise<{ foldersCount: number; tabsCount: number }> {
  const data = JSON.parse(jsonString) as import('../types').StorageData;
  await saveAllData(data);
  folders.set(data.folders);
  settings.set(data.settings);

  const tabsCount = data.folders.reduce((sum, f) => sum + f.tabs.length, 0);
  return { foldersCount: data.folders.length, tabsCount };
}

// 브라우저 탭 목록 가져오기 (선택용)
export async function fetchBrowserTabs(): Promise<chrome.tabs.Tab[]> {
  const currentSettings = get(settings);
  return getBrowserTabs(currentSettings.excludePatterns);
}

// 선택된 탭만 스크랩
export async function scrapeSelectedTabsAction(tabIds: number[]): Promise<{ folder: TabFolder; tabIds: number[] }> {
  isLoading.set(true);
  try {
    const newFolder = await scrapeSelectedTabs(tabIds);
    await addFolder(newFolder);
    folders.update(current => [newFolder, ...current]);
    return { folder: newFolder, tabIds };
  } finally {
    isLoading.set(false);
  }
}

// 탭 닫기
export async function closeTabsAction(tabIds: number[]): Promise<void> {
  await closeTabs(tabIds);
}

// 도메인별 분류 저장 (특정 폴더에서 특정 도메인 탭을 새 폴더로 이동)
export async function extractTabsByDomain(folderId: string, domain: string): Promise<{ newFolderId: string; count: number }> {
  const data = await getAllData();
  const sourceFolder = data.folders.find(f => f.id === folderId);

  if (!sourceFolder) throw new Error('폴더를 찾을 수 없습니다.');

  const lowerDomain = domain.toLowerCase();
  const matchingTabs = sourceFolder.tabs.filter(t => {
    try {
      return new URL(t.url).hostname.toLowerCase().includes(lowerDomain);
    } catch {
      return t.url.toLowerCase().includes(lowerDomain);
    }
  });

  if (matchingTabs.length === 0) {
    throw new Error('해당 도메인의 탭이 없습니다.');
  }

  // 새 폴더 생성
  const newFolder: import('../types').TabFolder = {
    id: crypto.randomUUID(),
    name: `${domain}_${Date.now()}`,
    displayName: `${domain} (${matchingTabs.length}개)`,
    createdAt: Date.now(),
    tabs: matchingTabs,
  };

  // 원본 폴더에서 해당 탭 제거
  sourceFolder.tabs = sourceFolder.tabs.filter(t => !matchingTabs.includes(t));

  // 새 폴더 추가
  data.folders.unshift(newFolder);

  // 원본 폴더가 비었으면 삭제
  if (sourceFolder.tabs.length === 0) {
    data.folders = data.folders.filter(f => f.id !== folderId);
  }

  await saveAllData(data);

  // 스토어 업데이트
  folders.set(data.folders);

  return { newFolderId: newFolder.id, count: matchingTabs.length };
}

// 폴더 통합 (여러 폴더를 하나로 합치기)
export async function mergeFolders(folderIds: string[], newDisplayName: string): Promise<{ folderId: string; tabCount: number; domainsAdded: number }> {
  const data = await getAllData();
  const foldersToMerge = data.folders.filter(f => folderIds.includes(f.id));

  if (foldersToMerge.length < 2) {
    throw new Error('통합할 폴더가 2개 이상 필요합니다.');
  }

  // 모든 탭 수집 (중복 URL 제거)
  const urlSet = new Set<string>();
  const allTabs: import('../types').ScrapedTab[] = [];
  const domainSet = new Set<string>();

  for (const folder of foldersToMerge) {
    for (const tab of folder.tabs) {
      if (!urlSet.has(tab.url)) {
        urlSet.add(tab.url);
        allTabs.push(tab);

        // 도메인 추출
        try {
          const hostname = new URL(tab.url).hostname.toLowerCase();
          domainSet.add(hostname);
        } catch {
          // URL 파싱 실패 시 무시
        }
      }
    }
  }

  // 새 통합 폴더 생성
  const mergedFolder: import('../types').TabFolder = {
    id: crypto.randomUUID(),
    name: `merged_${Date.now()}`,
    displayName: newDisplayName,
    createdAt: Date.now(),
    tabs: allTabs,
  };

  // 기존 폴더들 제거하고 새 폴더 추가
  data.folders = data.folders.filter(f => !folderIds.includes(f.id));
  data.folders.unshift(mergedFolder);

  await saveAllData(data);
  folders.set(data.folders);

  // 도메인 매핑 처리
  const currentSettings = get(settings);
  let domainsAdded = 0;
  let domainsUpdated = 0;

  // domainMappings가 undefined인 경우 빈 배열로 초기화
  if (!currentSettings.domainMappings) {
    currentSettings.domainMappings = [];
  }

  // 1. 병합되는 폴더들에 연결된 기존 매핑을 새 폴더로 업데이트
  for (const mapping of currentSettings.domainMappings) {
    if (folderIds.includes(mapping.folderId)) {
      mapping.folderId = mergedFolder.id;
      mapping.folderName = newDisplayName;
      domainsUpdated++;
    }
  }

  // 2. 새로운 도메인 추가 (기존에 매핑되지 않은 도메인만)
  for (const domain of domainSet) {
    const existingMapping = currentSettings.domainMappings.find(m => m.domain === domain);
    if (!existingMapping) {
      currentSettings.domainMappings.push({
        domain,
        folderId: mergedFolder.id,
        folderName: newDisplayName,
      });
      domainsAdded++;
    }
  }

  if (domainsAdded > 0 || domainsUpdated > 0) {
    await saveSettings(currentSettings);
    settings.set(currentSettings);
  }

  return { folderId: mergedFolder.id, tabCount: allTabs.length, domainsAdded };
}

// 도메인 매핑 추가/업데이트
export async function addDomainMapping(domain: string, folderId: string, folderName: string): Promise<void> {
  const currentSettings = get(settings);
  const lowerDomain = domain.toLowerCase();

  // 기존 매핑 업데이트 또는 새로 추가
  const existingIndex = currentSettings.domainMappings.findIndex(m => m.domain.toLowerCase() === lowerDomain);

  const newMapping: import('../types').DomainMapping = {
    domain: lowerDomain,
    folderId,
    folderName,
  };

  if (existingIndex >= 0) {
    currentSettings.domainMappings[existingIndex] = newMapping;
  } else {
    currentSettings.domainMappings.push(newMapping);
  }

  await saveSettings(currentSettings);
  settings.set(currentSettings);
}

// 도메인 매핑 삭제
export async function removeDomainMapping(domain: string): Promise<void> {
  const currentSettings = get(settings);
  currentSettings.domainMappings = currentSettings.domainMappings.filter(
    m => m.domain.toLowerCase() !== domain.toLowerCase()
  );
  await saveSettings(currentSettings);
  settings.set(currentSettings);
}

// 도메인 매핑 기반 스마트 저장 (매핑된 도메인은 해당 폴더에, 나머지는 새 폴더에)
export async function scrapeWithDomainMapping(currentWindowOnly = false): Promise<{
  mappedCount: number;
  newFolderCount: number;
  totalTabs: number;
}> {
  isLoading.set(true);
  try {
    const currentSettings = get(settings);
    const queryOptions: chrome.tabs.QueryInfo = currentWindowOnly ? { currentWindow: true } : {};
    const tabs = await chrome.tabs.query(queryOptions);
    const now = Date.now();

    // 탭 스크랩
    const scrapedTabs = tabs
      .filter(tab => tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://'))
      .filter(tab => !currentSettings.excludePatterns.some(p => tab.url!.toLowerCase().includes(p.toLowerCase())))
      .map(tab => ({
        id: crypto.randomUUID(),
        url: tab.url!,
        title: tab.title || tab.url!,
        favicon: tab.favIconUrl,
        scrapedAt: now,
      }));

    const data = await getAllData();
    const unmappedTabs: import('../types').ScrapedTab[] = [];
    let mappedCount = 0;

    // 각 탭을 도메인 매핑에 따라 분류
    for (const tab of scrapedTabs) {
      let hostname = '';
      try {
        hostname = new URL(tab.url).hostname.toLowerCase();
      } catch {
        hostname = tab.url.toLowerCase();
      }

      // 매핑 찾기 (도메인이 매핑 패턴을 포함하는지 확인)
      const mapping = currentSettings.domainMappings.find(m => hostname.includes(m.domain));

      if (mapping) {
        // 매핑된 폴더 찾기
        const targetFolder = data.folders.find(f => f.id === mapping.folderId);
        if (targetFolder) {
          // 중복 URL 체크
          if (!targetFolder.tabs.some(t => t.url === tab.url)) {
            targetFolder.tabs.push(tab);
            mappedCount++;
          }
        } else {
          // 폴더가 삭제된 경우 unmapped로
          unmappedTabs.push(tab);
        }
      } else {
        unmappedTabs.push(tab);
      }
    }

    // 매핑되지 않은 탭은 새 폴더로
    let newFolderCount = 0;
    if (unmappedTabs.length > 0) {
      const folderName = generateFolderName();
      const newFolder: import('../types').TabFolder = {
        id: crypto.randomUUID(),
        name: folderName.name,
        displayName: folderName.displayName,
        createdAt: now,
        tabs: unmappedTabs,
      };
      data.folders.unshift(newFolder);
      newFolderCount = 1;
    }

    await saveAllData(data);
    folders.set(data.folders);

    return {
      mappedCount,
      newFolderCount,
      totalTabs: scrapedTabs.length,
    };
  } finally {
    isLoading.set(false);
  }
}

// 폴더명 생성 헬퍼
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
