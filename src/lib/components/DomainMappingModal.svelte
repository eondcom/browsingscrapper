<script lang="ts">
  import { X, Link2, Trash2, Plus, FolderOpen, Maximize2 } from 'lucide-svelte';
  import type { TabFolder, DomainMapping } from '../types';
  import { settings, folders, addDomainMapping, removeDomainMapping } from '../stores/folders';

  export let isOpen = false;
  export let onClose: () => void;

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }

  let newDomain = '';
  let selectedFolderId = '';
  let isAdding = false;

  $: folderList = $folders;
  $: mappings = $settings.domainMappings || [];

  async function handleAdd() {
    if (!newDomain.trim() || !selectedFolderId) return;

    isAdding = true;
    try {
      const folder = folderList.find(f => f.id === selectedFolderId);
      if (folder) {
        await addDomainMapping(newDomain.trim(), selectedFolderId, folder.displayName);
        newDomain = '';
        selectedFolderId = '';
      }
    } finally {
      isAdding = false;
    }
  }

  async function handleRemove(domain: string) {
    if (confirm(`"${domain}" 매핑을 삭제하시겠습니까?`)) {
      await removeDomainMapping(domain);
    }
  }

  function getFolderName(folderId: string): string {
    const folder = folderList.find(f => f.id === folderId);
    return folder?.displayName || '(삭제된 폴더)';
  }
</script>

{#if isOpen}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    on:click={onClose}
  >
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[80vh] flex flex-col overflow-hidden"
      on:click|stopPropagation
    >
      <!-- 헤더 -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div class="min-w-0 flex-1">
          <h2 class="font-semibold text-slate-800">도메인 자동 저장 설정</h2>
          <p class="text-xs text-slate-500">도메인별로 저장될 폴더를 지정합니다</p>
        </div>
        <button
          on:click={onClose}
          class="p-1 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
        >
          <X size={20} class="text-slate-500" />
        </button>
      </div>

      <!-- 새 매핑 추가 -->
      <div class="px-4 py-3 border-b border-slate-200 space-y-3">
        <div>
          <label for="new-domain" class="block text-xs text-slate-500 mb-1">도메인</label>
          <input
            id="new-domain"
            type="text"
            bind:value={newDomain}
            placeholder="예: youtube.com"
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label for="target-folder" class="block text-xs text-slate-500 mb-1">저장할 폴더</label>
          <select
            id="target-folder"
            bind:value={selectedFolderId}
            class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
          >
            <option value="">폴더 선택...</option>
            {#each folderList as folder (folder.id)}
              <option value={folder.id}>{folder.displayName} ({folder.tabs.length}개)</option>
            {/each}
          </select>
        </div>
        <button
          on:click={handleAdd}
          disabled={!newDomain.trim() || !selectedFolderId || isAdding}
          class="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white text-sm rounded-lg transition-colors"
        >
          <Plus size={16} />
          <span>매핑 추가</span>
        </button>
      </div>

      <!-- 매핑 목록 -->
      <div class="flex-1 overflow-y-auto p-4">
        {#if mappings.length === 0}
          <div class="text-center py-8">
            <Link2 size={32} class="mx-auto text-slate-300 mb-2" />
            <p class="text-slate-400 text-sm">등록된 도메인 매핑이 없습니다</p>
            <p class="text-slate-400 text-xs mt-1">위에서 도메인과 폴더를 연결하세요</p>
          </div>
        {:else}
          <div class="space-y-2">
            {#each mappings as mapping (mapping.domain)}
              <div class="flex items-center gap-3 px-3 py-2 bg-slate-50 rounded-lg">
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium text-slate-700">{mapping.domain}</p>
                  <div class="flex items-center gap-1 text-xs text-slate-400">
                    <FolderOpen size={12} />
                    <span class="truncate">{getFolderName(mapping.folderId)}</span>
                  </div>
                </div>
                <button
                  on:click={() => handleRemove(mapping.domain)}
                  class="p-1.5 hover:bg-red-100 rounded transition-colors"
                  title="매핑 삭제"
                >
                  <Trash2 size={14} class="text-red-500" />
                </button>
              </div>
            {/each}
          </div>
        {/if}
      </div>

      <!-- 설명 -->
      <div class="px-4 py-3 bg-slate-50 rounded-b-lg">
        <p class="text-xs text-slate-500">
          "스마트 저장" 사용 시 매핑된 도메인의 탭은 해당 폴더에 자동으로 추가됩니다.
        </p>
      </div>
    </div>
  </div>
{/if}
