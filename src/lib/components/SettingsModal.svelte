<script lang="ts">
  import { X, Plus, Trash2, Settings, Download, Upload, Info, Maximize2 } from 'lucide-svelte';
  import { settings, updateExcludePatterns, exportAllData, importAllData } from '../stores/folders';

  export let isOpen = false;
  export let onClose: () => void;

  const VERSION = '1.2.3';

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }

  let patterns: string[] = [];
  let newPattern = '';
  let fileInput: HTMLInputElement;

  $: if (isOpen) {
    patterns = [...$settings.excludePatterns];
  }

  function addPattern() {
    const trimmed = newPattern.trim();
    if (trimmed && !patterns.includes(trimmed)) {
      patterns = [...patterns, trimmed];
      newPattern = '';
    }
  }

  function removePattern(index: number) {
    patterns = patterns.filter((_, i) => i !== index);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      addPattern();
    }
  }

  async function save() {
    await updateExcludePatterns(patterns);
    onClose();
  }

  // 내보내기
  async function handleExport() {
    const data = await exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `browser-scraper-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // 가져오기
  function handleImportClick() {
    fileInput.click();
  }

  async function handleFileChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = await importAllData(text);
      alert(`가져오기 완료!\n폴더: ${result.foldersCount}개\n탭: ${result.tabsCount}개`);
      onClose();
    } catch (err) {
      alert('파일 형식이 올바르지 않습니다.');
    }

    input.value = '';
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 bg-black/30 z-40 flex items-start justify-center sm:pt-10">
  <div class="w-full h-full sm:h-auto sm:max-h-[95vh] sm:max-w-lg sm:rounded-xl bg-white z-50 flex flex-col shadow-2xl">
    <!-- 헤더 -->
    <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200">
      <div class="flex items-center gap-2">
        <Settings size={18} class="text-slate-600" />
        <h2 class="font-semibold text-slate-800">설정</h2>
      </div>
      <button on:click={onClose} class="p-1 hover:bg-slate-100 rounded">
        <X size={18} class="text-slate-500" />
      </button>
    </div>

    <!-- 본문 -->
    <div class="flex-1 overflow-y-auto p-4 space-y-6">
      <!-- 제외 패턴 -->
      <section>
        <h3 class="text-sm font-medium text-slate-700 mb-2">제외할 URL 패턴</h3>
        <p class="text-xs text-slate-500 mb-3">
          아래 패턴이 포함된 URL은 스크랩되지 않습니다.
        </p>

        <div class="flex gap-2 mb-3">
          <input
            type="text"
            bind:value={newPattern}
            on:keydown={handleKeydown}
            placeholder="예: facebook.com, gmail"
            class="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            on:click={addPattern}
            disabled={!newPattern.trim()}
            class="px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-200 text-white rounded-lg"
          >
            <Plus size={18} />
          </button>
        </div>

        <div class="space-y-2 max-h-[120px] overflow-y-auto">
          {#if patterns.length === 0}
            <p class="text-sm text-slate-400 text-center py-4">
              등록된 제외 패턴이 없습니다
            </p>
          {:else}
            {#each patterns as pattern, index}
              <div class="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-lg">
                <span class="text-sm text-slate-700">{pattern}</span>
                <button
                  on:click={() => removePattern(index)}
                  class="p-1 hover:bg-red-100 rounded"
                >
                  <Trash2 size={14} class="text-red-500" />
                </button>
              </div>
            {/each}
          {/if}
        </div>
      </section>

      <!-- 데이터 관리 -->
      <section>
        <h3 class="text-sm font-medium text-slate-700 mb-3">데이터 관리</h3>
        <div class="flex gap-2">
          <button
            on:click={handleExport}
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm"
          >
            <Download size={16} class="text-slate-600" />
            <span>내보내기</span>
          </button>
          <button
            on:click={handleImportClick}
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm"
          >
            <Upload size={16} class="text-slate-600" />
            <span>가져오기</span>
          </button>
          <input
            type="file"
            accept=".json"
            bind:this={fileInput}
            on:change={handleFileChange}
            class="hidden"
          />
        </div>
      </section>

      <!-- 정보 -->
      <section class="pt-4 border-t border-slate-100">
        <div class="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
          <Info size={18} class="text-blue-500 flex-shrink-0 mt-0.5" />
          <div class="text-sm">
            <p class="font-medium text-slate-700 mb-1">Browser Scraper v{VERSION}</p>
            <p class="text-slate-500 text-xs mb-2">
              현재 열린 탭을 스크랩하여 폴더별로 관리합니다.
            </p>
            <div class="text-xs text-slate-400 space-y-0.5">
              <p>만든이: <a href="https://eond.com" target="_blank" class="text-blue-500 hover:underline">이온디</a></p>
              <p>제작 문의: <a href="http://kakao.eond.com" target="_blank" class="text-blue-500 hover:underline">kakao.eond.com</a></p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- 푸터 -->
    <div class="flex gap-2 px-4 py-3 border-t border-slate-200">
      <button
        on:click={onClose}
        class="flex-1 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200"
      >
        취소
      </button>
      <button
        on:click={save}
        class="flex-1 px-4 py-2.5 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium"
      >
        저장
      </button>
    </div>
  </div>
  </div>
{/if}
