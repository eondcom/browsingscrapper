import type { StorageData, TabFolder, UserSettings } from '../types';

const STORAGE_KEY = 'browserScraperData';

function getDefaultSettings(): UserSettings {
  return { sortBy: 'date', sortOrder: 'desc', excludePatterns: [] };
}

function getDefaultData(): StorageData {
  return { folders: [], settings: getDefaultSettings() };
}

// 전체 데이터 가져오기
export async function getAllData(): Promise<StorageData> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || getDefaultData();
}

// 전체 데이터 저장
export async function saveAllData(data: StorageData): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
}

// 폴더 목록만 가져오기
export async function getFolders(): Promise<TabFolder[]> {
  const data = await getAllData();
  return data.folders;
}

// 폴더 추가
export async function addFolder(folder: TabFolder): Promise<void> {
  const data = await getAllData();
  data.folders.unshift(folder);
  await saveAllData(data);
}

// 폴더 수정 (이름 변경)
export async function updateFolder(folderId: string, updates: Partial<TabFolder>): Promise<void> {
  const data = await getAllData();
  const folder = data.folders.find(f => f.id === folderId);
  if (folder) {
    Object.assign(folder, updates);
    await saveAllData(data);
  }
}

// 폴더 삭제
export async function deleteFolder(folderId: string): Promise<void> {
  const data = await getAllData();
  data.folders = data.folders.filter(f => f.id !== folderId);
  await saveAllData(data);
}

// 개별 탭 삭제
export async function deleteTab(folderId: string, tabId: string): Promise<void> {
  const data = await getAllData();
  const folder = data.folders.find(f => f.id === folderId);
  if (folder) {
    folder.tabs = folder.tabs.filter(t => t.id !== tabId);
    // 폴더에 탭이 없으면 폴더도 삭제
    if (folder.tabs.length === 0) {
      data.folders = data.folders.filter(f => f.id !== folderId);
    }
    await saveAllData(data);
  }
}

// 설정 가져오기
export async function getSettings(): Promise<UserSettings> {
  const data = await getAllData();
  return data.settings;
}

// 설정 저장
export async function saveSettings(settings: UserSettings): Promise<void> {
  const data = await getAllData();
  data.settings = settings;
  await saveAllData(data);
}

// 폴더 동기화 (교체)
export async function syncFolderReplace(folderId: string, newTabs: import('../types').ScrapedTab[]): Promise<void> {
  const data = await getAllData();
  const folder = data.folders.find(f => f.id === folderId);
  if (folder) {
    folder.tabs = newTabs;
    await saveAllData(data);
  }
}

// 폴더 동기화 (추가/병합)
export async function syncFolderMerge(folderId: string, newTabs: import('../types').ScrapedTab[]): Promise<void> {
  const data = await getAllData();
  const folder = data.folders.find(f => f.id === folderId);
  if (folder) {
    // 중복 URL 제거하며 병합
    const existingUrls = new Set(folder.tabs.map(t => t.url));
    const uniqueNewTabs = newTabs.filter(t => !existingUrls.has(t.url));
    folder.tabs = [...folder.tabs, ...uniqueNewTabs];
    await saveAllData(data);
  }
}
