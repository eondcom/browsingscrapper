// 개별 탭 데이터
export interface ScrapedTab {
  id: string;
  url: string;
  title: string;
  favicon?: string;
  scrapedAt: number;
}

// 폴더 데이터
export interface TabFolder {
  id: string;
  name: string;           // "202601201430"
  displayName: string;    // "2026년 01월 20일 14:30"
  createdAt: number;
  tabs: ScrapedTab[];
}

// 전체 저장 데이터 구조
export interface StorageData {
  folders: TabFolder[];
  settings: UserSettings;
}

// 도메인-폴더 매핑 (도메인별 자동 저장 폴더 지정)
export interface DomainMapping {
  domain: string;       // 예: "youtube.com"
  folderId: string;     // 매핑된 폴더 ID
  folderName: string;   // 폴더 표시명 (폴더 삭제 시 참조용)
}

// 사용자 설정
export interface UserSettings {
  sortBy: 'date' | 'title' | 'url';
  sortOrder: 'asc' | 'desc';
  excludePatterns: string[];  // 제외할 URL 패턴 (도메인 또는 키워드)
  domainMappings: DomainMapping[];  // 도메인별 자동 저장 폴더 매핑
}

// 정렬 옵션
export type SortOption = 'date' | 'title' | 'url';
export type SortOrder = 'asc' | 'desc';
