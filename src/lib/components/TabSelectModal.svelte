<script lang="ts">
  import { X, Globe, Filter, Search, Maximize2 } from 'lucide-svelte';
  import { fetchBrowserTabs, scrapeSelectedTabsAction, closeTabsAction } from '../stores/folders';

  export let isOpen = false;
  export let onClose: () => void;

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }

  let tabs: chrome.tabs.Tab[] = [];
  let filteredTabs: chrome.tabs.Tab[] = [];
  let filterQuery = '';
  let isLoading = false;
  let closeAfterSave = false;

  $: if (isOpen) {
    loadTabs();
  }

  // 필터 적용
  $: {
    if (filterQuery.trim()) {
      const query = filterQuery.toLowerCase();
      filteredTabs = tabs.filter(tab => {
        const url = (tab.url || '').toLowerCase();
        const title = (tab.title || '').toLowerCase();
        return url.includes(query) || title.includes(query);
      });
    } else {
      filteredTabs = [];
    }
  }

  async function loadTabs() {
    isLoading = true;
    filterQuery = '';
    tabs = await fetchBrowserTabs();
    filteredTabs = [];
    isLoading = false;
  }

  function getDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

  async function saveFiltered() {
    if (filteredTabs.length === 0) {
      alert('저장할 탭이 없습니다. 도메인이나 키워드를 입력하세요.');
      return;
    }

    const tabIds = filteredTabs.map(t => t.id).filter((id): id is number => id !== undefined);
    const { folder } = await scrapeSelectedTabsAction(tabIds);

    if (closeAfterSave) {
      await closeTabsAction(tabIds);
      alert(`${folder.tabs.length}개 탭이 저장되고 닫혔습니다.`);
    } else {
      alert(`${folder.tabs.length}개 탭이 저장되었습니다.`);
    }

    onClose();
  }
</script>

{#if isOpen}
  <!-- 반응형 모달 -->
  <div class="fixed inset-0 bg-black/30 z-40 flex items-start justify-center sm:pt-10">
  <div class="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-xl bg-white z-50 flex flex-col shadow-2xl">
    <!-- 헤더 -->
    <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white">
      <div class="flex items-center gap-2">
        <Filter size={18} class="text-blue-500" />
        <h2 class="font-semibold text-slate-800">도메인/URL 필터 저장</h2>
      </div>
      <button on:click={onClose} class="p-1 hover:bg-slate-100 rounded">
        <X size={18} class="text-slate-500" />
      </button>
    </div>

    <!-- 필터 입력 -->
    <div class="px-4 py-3 border-b border-slate-100 bg-slate-50">
      <div class="relative">
        <Search size={16} class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          bind:value={filterQuery}
          placeholder="도메인 또는 키워드 입력 (예: github.com, youtube)"
          class="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          autofocus
        />
      </div>
      <p class="text-xs text-slate-500 mt-2">
        입력한 텍스트가 포함된 탭만 필터링됩니다. 총 {tabs.length}개 탭 중 <strong class="text-blue-600">{filteredTabs.length}개</strong> 일치
      </p>
    </div>

    <!-- 필터된 탭 목록 -->
    <div class="flex-1 overflow-y-auto">
      {#if isLoading}
        <div class="flex items-center justify-center py-12">
          <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        </div>
      {:else if !filterQuery.trim()}
        <div class="text-center py-12 text-slate-400">
          <Filter size={32} class="mx-auto mb-2 opacity-50" />
          <p class="text-sm">도메인이나 키워드를 입력하세요</p>
          <p class="text-xs mt-1">예: naver.com, github, youtube</p>
        </div>
      {:else if filteredTabs.length === 0}
        <div class="text-center py-12 text-slate-400">
          <p class="text-sm">"{filterQuery}"와 일치하는 탭이 없습니다</p>
        </div>
      {:else}
        {#each filteredTabs as tab (tab.id)}
          <div class="flex items-center gap-3 px-4 py-2.5 border-b border-slate-50">
            {#if tab.favIconUrl}
              <img src={tab.favIconUrl} alt="" class="w-4 h-4 flex-shrink-0" />
            {:else}
              <Globe size={16} class="text-slate-400 flex-shrink-0" />
            {/if}
            <div class="flex-1 min-w-0">
              <div class="text-sm text-slate-700 truncate">{tab.title}</div>
              <div class="text-xs text-slate-400 truncate">{getDomain(tab.url || '')}</div>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <!-- 푸터 -->
    <div class="px-4 py-3 border-t border-slate-200 bg-white space-y-3">
      <label class="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          bind:checked={closeAfterSave}
          class="w-4 h-4 rounded border-slate-300 text-blue-500 focus:ring-blue-500"
        />
        <span class="text-sm text-slate-600">저장 후 해당 탭 닫기</span>
      </label>

      <div class="flex gap-2">
        <button
          on:click={onClose}
          class="flex-1 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
        >
          취소
        </button>
        <button
          on:click={saveFiltered}
          disabled={filteredTabs.length === 0}
          class="flex-1 px-4 py-2.5 text-sm bg-blue-500 hover:bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg font-medium"
        >
          {filteredTabs.length}개 탭 저장
        </button>
      </div>
    </div>
  </div>
  </div>
{/if}
