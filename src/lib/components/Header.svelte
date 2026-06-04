<script lang="ts">
  import { onMount } from 'svelte';
  import { FolderPlus, Settings, ListChecks, Maximize2, ChevronDown, Monitor, Layers, Grid3x3, Combine, Link2, Zap } from 'lucide-svelte';
  import { scrapeCurrentTabs, scrapeTabsGrouped, scrapeWithDomainMapping, isLoading, folders, settings } from '../stores/folders';
  import SettingsModal from './SettingsModal.svelte';
  import TabSelectModal from './TabSelectModal.svelte';
  import FolderMergeModal from './FolderMergeModal.svelte';
  import DomainMappingModal from './DomainMappingModal.svelte';

  let showSettings = false;
  let showTabSelect = false;
  let showSaveMenu = false;
  let isFullscreen = false;
  let showGroupModal = false;
  let minTabsForGroup = 3;
  let groupCurrentWindowOnly = false;
  let showMergeModal = false;
  let showMappingModal = false;

  onMount(() => {
    isFullscreen = window.innerWidth > 700;
    window.addEventListener('resize', () => {
      isFullscreen = window.innerWidth > 700;
    });
  });

  async function handleScrapeAll() {
    showSaveMenu = false;
    const count = await scrapeCurrentTabs(false);
    alert(`${count}개 탭이 저장되었습니다.`);
  }

  async function handleScrapeCurrentWindow() {
    showSaveMenu = false;
    const count = await scrapeCurrentTabs(true);
    alert(`현재 창의 ${count}개 탭이 저장되었습니다.`);
  }

  function openGroupModal() {
    showSaveMenu = false;
    showGroupModal = true;
  }

  async function handleScrapeGrouped() {
    showGroupModal = false;
    const result = await scrapeTabsGrouped(groupCurrentWindowOnly, minTabsForGroup);
    alert(`${result.tabCount}개 탭이 ${result.folderCount}개 폴더로 분류 저장되었습니다.`);
  }

  async function handleSmartSave() {
    showSaveMenu = false;
    const result = await scrapeWithDomainMapping(false);
    if (result.mappedCount > 0) {
      alert(`총 ${result.totalTabs}개 탭 저장\n- 매핑된 폴더로: ${result.mappedCount}개\n- 새 폴더: ${result.totalTabs - result.mappedCount}개`);
    } else {
      alert(`${result.totalTabs}개 탭이 새 폴더에 저장되었습니다.`);
    }
  }

  function openMergeModal() {
    showSaveMenu = false;
    showMergeModal = true;
  }

  function openMappingModal() {
    showSaveMenu = false;
    showMappingModal = true;
  }

  $: hasMappings = ($settings.domainMappings?.length || 0) > 0;

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }
</script>

<header class="sticky top-0 bg-white border-b border-slate-200 px-4 py-3 z-10">
  <div class="flex items-center justify-between gap-3">
    <h1 class="text-lg font-semibold text-slate-800 whitespace-nowrap flex-shrink-0">Browser Scraper</h1>
    <div class="flex items-center gap-1.5 flex-shrink-0">
      {#if !isFullscreen}
        <button
          on:click={openInNewTab}
          class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          title="새 탭에서 열기"
        >
          <Maximize2 size={18} class="text-slate-600" />
        </button>
      {/if}
      <button
        on:click={() => showSettings = true}
        class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        title="설정"
      >
        <Settings size={18} class="text-slate-600" />
      </button>
      <button
        on:click={() => showTabSelect = true}
        class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        title="필터 저장"
      >
        <ListChecks size={18} class="text-slate-600" />
      </button>
      <button
        on:click={openMergeModal}
        class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        title="폴더 통합"
      >
        <Combine size={18} class="text-slate-600" />
      </button>
      <button
        on:click={openMappingModal}
        class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        title="도메인 매핑 설정"
      >
        <Link2 size={18} class={hasMappings ? "text-green-600" : "text-slate-600"} />
      </button>

      <!-- 저장 버튼 (드롭다운) -->
      <div class="relative">
        <button
          on:click={() => showSaveMenu = !showSaveMenu}
          disabled={$isLoading}
          class="flex items-center gap-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <FolderPlus size={18} />
          <span>저장</span>
          <ChevronDown size={16} />
        </button>

        {#if showSaveMenu}
          <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
          <div
            class="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 min-w-[180px] overflow-hidden"
            on:mouseleave={() => showSaveMenu = false}
          >
            <button
              on:click={handleScrapeAll}
              class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
            >
              <Layers size={18} class="text-slate-500" />
              <div>
                <p class="text-sm font-medium text-slate-700">전체 창 저장</p>
                <p class="text-xs text-slate-400">모든 창의 탭 저장</p>
              </div>
            </button>
            <button
              on:click={handleScrapeCurrentWindow}
              class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 border-t border-slate-100"
            >
              <Monitor size={18} class="text-slate-500" />
              <div>
                <p class="text-sm font-medium text-slate-700">현재 창만 저장</p>
                <p class="text-xs text-slate-400">이 창의 탭만 저장</p>
              </div>
            </button>
            <button
              on:click={openGroupModal}
              class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 border-t border-slate-100"
            >
              <Grid3x3 size={18} class="text-purple-500" />
              <div>
                <p class="text-sm font-medium text-slate-700">도메인별 분류 저장</p>
                <p class="text-xs text-slate-400">도메인별 폴더로 분류</p>
              </div>
            </button>
            {#if hasMappings}
              <button
                on:click={handleSmartSave}
                class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 border-t border-slate-100"
              >
                <Zap size={18} class="text-green-500" />
                <div>
                  <p class="text-sm font-medium text-slate-700">스마트 저장</p>
                  <p class="text-xs text-slate-400">매핑된 폴더에 자동 분류</p>
                </div>
              </button>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
</header>

<SettingsModal bind:isOpen={showSettings} onClose={() => showSettings = false} />
<TabSelectModal bind:isOpen={showTabSelect} onClose={() => showTabSelect = false} />
<FolderMergeModal bind:isOpen={showMergeModal} folders={$folders} onClose={() => showMergeModal = false} />
<DomainMappingModal bind:isOpen={showMappingModal} onClose={() => showMappingModal = false} />

<!-- 도메인별 그룹 저장 모달 -->
{#if showGroupModal}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    on:click={() => showGroupModal = false}
  >
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 overflow-hidden"
      on:click|stopPropagation
    >
      <div class="px-4 py-3 border-b border-slate-200">
        <h3 class="font-semibold text-slate-800">도메인별 분류 저장</h3>
        <p class="text-xs text-slate-500 mt-1">탭을 도메인별로 분류하여 저장합니다</p>
      </div>

      <div class="p-4 space-y-4">
        <div>
          <label for="min-tabs" class="block text-sm text-slate-600 mb-2">
            최소 탭 수 (이상이면 별도 폴더로)
          </label>
          <input
            id="min-tabs"
            type="number"
            min="1"
            max="100"
            bind:value={minTabsForGroup}
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
          />
          <p class="text-xs text-slate-400 mt-1">
            해당 수 미만인 도메인은 "기타" 폴더에 저장됩니다
          </p>
        </div>

        <label class="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            bind:checked={groupCurrentWindowOnly}
            class="w-4 h-4 text-blue-500 rounded border-slate-300 focus:ring-blue-500"
          />
          <span class="text-sm text-slate-700">현재 창 탭만 저장</span>
        </label>
      </div>

      <div class="px-4 py-3 bg-slate-50 flex justify-end gap-2">
        <button
          on:click={() => showGroupModal = false}
          class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
        >
          취소
        </button>
        <button
          on:click={handleScrapeGrouped}
          disabled={$isLoading}
          class="px-4 py-2 text-sm bg-purple-500 hover:bg-purple-600 disabled:bg-purple-300 text-white rounded-lg transition-colors"
        >
          {$isLoading ? '처리 중...' : '분류 저장'}
        </button>
      </div>
    </div>
  </div>
{/if}
