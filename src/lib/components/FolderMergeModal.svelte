<script lang="ts">
  import { X, FolderOpen, Check, Maximize2 } from 'lucide-svelte';
  import type { TabFolder } from '../types';
  import { mergeFolders } from '../stores/folders';

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }

  export let isOpen = false;
  export let folders: TabFolder[] = [];
  export let onClose: () => void;

  let selectedFolderIds: string[] = [];
  let mergedName = '';
  let isProcessing = false;

  function toggleFolder(folderId: string) {
    const index = selectedFolderIds.indexOf(folderId);
    if (index >= 0) {
      selectedFolderIds = selectedFolderIds.filter(id => id !== folderId);
    } else {
      selectedFolderIds = [...selectedFolderIds, folderId];
    }

    // 자동 이름 생성
    if (selectedFolderIds.length > 0) {
      const selectedFolders = folders.filter(f => selectedFolderIds.includes(f.id));
      const totalTabs = selectedFolders.reduce((sum, f) => sum + f.tabs.length, 0);
      mergedName = `통합 폴더 (${totalTabs}개 탭)`;
    } else {
      mergedName = '';
    }
  }

  async function handleMerge() {
    if (selectedFolderIds.length < 2 || !mergedName.trim()) return;

    isProcessing = true;
    try {
      const result = await mergeFolders(selectedFolderIds, mergedName.trim());
      let message = `${result.tabCount}개 탭이 통합되었습니다.`;
      if (result.domainsAdded > 0) {
        message += `\n${result.domainsAdded}개 도메인이 자동 매핑되었습니다.`;
      }
      alert(message);
      handleClose();
    } catch (error) {
      alert(error instanceof Error ? error.message : '통합 중 오류가 발생했습니다.');
    } finally {
      isProcessing = false;
    }
  }

  function handleClose() {
    selectedFolderIds = [];
    mergedName = '';
    onClose();
  }

  $: selectedSet = new Set(selectedFolderIds);
</script>

{#if isOpen}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    on:click={handleClose}
  >
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col overflow-hidden"
      on:click|stopPropagation
    >
      <!-- 헤더 -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div>
          <h2 class="font-semibold text-slate-800">폴더 통합</h2>
          <p class="text-xs text-slate-500">통합할 폴더를 2개 이상 선택하세요</p>
        </div>
        <button
          on:click={handleClose}
          class="p-1 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X size={20} class="text-slate-500" />
        </button>
      </div>

      <!-- 폴더 목록 -->
      <div class="flex-1 overflow-y-auto p-4">
        {#if folders.length === 0}
          <p class="text-center text-slate-400 py-8">저장된 폴더가 없습니다</p>
        {:else}
          <div class="space-y-2">
            {#each folders as folder (folder.id)}
              <button
                on:click={() => toggleFolder(folder.id)}
                class="w-full flex items-center gap-3 px-3 py-2 rounded-lg border transition-colors {selectedSet.has(folder.id) ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}"
              >
                <div class="w-5 h-5 rounded border flex items-center justify-center {selectedSet.has(folder.id) ? 'bg-blue-500 border-blue-500' : 'border-slate-300'}">
                  {#if selectedSet.has(folder.id)}
                    <Check size={14} class="text-white" />
                  {/if}
                </div>
                <FolderOpen size={18} class="text-blue-500" />
                <div class="flex-1 text-left min-w-0">
                  <p class="text-sm font-medium text-slate-700 truncate">{folder.displayName}</p>
                  <p class="text-xs text-slate-400">{folder.tabs.length}개 탭</p>
                </div>
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <!-- 통합 이름 입력 -->
      {#if selectedFolderIds.length >= 2}
        <div class="px-4 py-3 border-t border-slate-200">
          <label for="merged-name" class="block text-sm text-slate-600 mb-2">통합 폴더 이름</label>
          <input
            id="merged-name"
            type="text"
            bind:value={mergedName}
            placeholder="통합 폴더 이름 입력"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
      {/if}

      <!-- 푸터 -->
      <div class="px-4 py-3 bg-slate-50 flex items-center justify-between rounded-b-lg">
        <span class="text-sm text-slate-500">
          {selectedFolderIds.length}개 폴더 선택됨
        </span>
        <div class="flex gap-2">
          <button
            on:click={handleClose}
            class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
          >
            취소
          </button>
          <button
            on:click={handleMerge}
            disabled={selectedFolderIds.length < 2 || !mergedName.trim() || isProcessing}
            class="px-4 py-2 text-sm bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-lg transition-colors"
          >
            {isProcessing ? '처리 중...' : '통합하기'}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
