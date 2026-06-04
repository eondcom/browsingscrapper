<script lang="ts">
  import { ChevronDown, ChevronRight, FolderOpen, Trash2, ExternalLink, Pencil, Check, X, RefreshCw, Scissors, Link2 } from 'lucide-svelte';
  import type { TabFolder } from '../types';
  import { deleteFolderAction, renameFolderAction, syncFolderReplaceAction, syncFolderMergeAction, showOpenModal, extractTabsByDomain, addDomainMapping, moveTabToFolder } from '../stores/folders';
  import TabItem from './TabItem.svelte';

  export let folder: TabFolder;

  let isOpen = false;
  let isEditing = false;
  let editName = folder.displayName;
  let isDragOver = false;

  function toggleOpen() {
    if (!isEditing) {
      isOpen = !isOpen;
    }
  }

  function startEdit(e: Event) {
    e.stopPropagation();
    isEditing = true;
    editName = folder.displayName;
  }

  async function saveEdit() {
    if (editName.trim() && editName !== folder.displayName) {
      await renameFolderAction(folder.id, editName.trim());
    }
    isEditing = false;
  }

  function cancelEdit() {
    editName = folder.displayName;
    isEditing = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }

  async function handleDelete(e: Event) {
    e.stopPropagation();
    if (confirm('이 폴더를 삭제하시겠습니까?')) {
      await deleteFolderAction(folder.id);
    }
  }

  function handleOpenAll(e: Event) {
    e.stopPropagation();
    showOpenModal(folder.tabs);
  }

  let showSyncMenu = false;

  function toggleSyncMenu(e: Event) {
    e.stopPropagation();
    showSyncMenu = !showSyncMenu;
  }

  async function handleSyncReplace(e: Event) {
    e.stopPropagation();
    showSyncMenu = false;
    if (confirm('현재 열린 탭으로 폴더 내용을 교체하시겠습니까?\n(기존 탭은 삭제됩니다)')) {
      const count = await syncFolderReplaceAction(folder.id);
      alert(`${count}개 탭으로 교체되었습니다.`);
    }
  }

  async function handleSyncMerge(e: Event) {
    e.stopPropagation();
    showSyncMenu = false;
    const count = await syncFolderMergeAction(folder.id);
    alert(`${count}개 새 탭이 추가되었습니다.`);
  }

  function closeSyncMenu() {
    showSyncMenu = false;
  }

  // 도메인 추출 관련 상태
  let showExtractModal = false;
  let extractDomain = '';
  let isExtracting = false;

  function openExtractModal(e: Event) {
    e.stopPropagation();
    showExtractModal = true;
    extractDomain = '';
  }

  function closeExtractModal() {
    showExtractModal = false;
    extractDomain = '';
  }

  async function handleExtract() {
    if (!extractDomain.trim()) return;

    isExtracting = true;
    try {
      const result = await extractTabsByDomain(folder.id, extractDomain.trim());
      alert(`${result.count}개 탭이 새 폴더로 이동되었습니다.`);
      closeExtractModal();
    } catch (error) {
      alert(error instanceof Error ? error.message : '추출 중 오류가 발생했습니다.');
    } finally {
      isExtracting = false;
    }
  }

  function handleExtractKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      handleExtract();
    } else if (e.key === 'Escape') {
      closeExtractModal();
    }
  }

  // 도메인 링크 관련 상태
  let showLinkModal = false;
  let linkDomain = '';
  let isLinking = false;

  function openLinkModal(e: Event) {
    e.stopPropagation();
    showLinkModal = true;
    // 폴더 이름에서 도메인 추출 시도
    const match = folder.displayName.match(/^([a-z0-9.-]+\.[a-z]{2,})/i);
    linkDomain = match ? match[1] : '';
  }

  function closeLinkModal() {
    showLinkModal = false;
    linkDomain = '';
  }

  async function handleLink() {
    if (!linkDomain.trim()) return;

    isLinking = true;
    try {
      await addDomainMapping(linkDomain.trim(), folder.id, folder.displayName);
      alert(`"${linkDomain.trim()}" 도메인이 이 폴더에 연결되었습니다.\n스마트 저장 시 해당 도메인 탭이 여기에 자동 저장됩니다.`);
      closeLinkModal();
    } catch (error) {
      alert(error instanceof Error ? error.message : '연결 중 오류가 발생했습니다.');
    } finally {
      isLinking = false;
    }
  }

  function handleLinkKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      handleLink();
    } else if (e.key === 'Escape') {
      closeLinkModal();
    }
  }

  // 드래그 앤 드롭 처리
  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    isDragOver = true;
  }

  function handleDragLeave() {
    isDragOver = false;
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    isDragOver = false;

    if (!e.dataTransfer) return;

    try {
      const data = JSON.parse(e.dataTransfer.getData('text/plain'));
      if (data.tabId && data.sourceFolderId && data.sourceFolderId !== folder.id) {
        await moveTabToFolder(data.sourceFolderId, folder.id, data.tabId);
      }
    } catch {
      // 유효하지 않은 드래그 데이터
    }
  }
</script>

<div
  class="bg-white rounded-lg border-2 overflow-hidden transition-colors {isDragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}"
  on:dragover={handleDragOver}
  on:dragleave={handleDragLeave}
  on:drop={handleDrop}
>
  <!-- 폴더 헤더 -->
  <button
    on:click={toggleOpen}
    class="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left"
  >
    <span class="text-slate-400">
      {#if isOpen}
        <ChevronDown size={18} />
      {:else}
        <ChevronRight size={18} />
      {/if}
    </span>

    <FolderOpen size={18} class="text-blue-500" />

    <div class="flex-1 min-w-0">
      {#if isEditing}
        <input
          type="text"
          bind:value={editName}
          on:keydown={handleKeydown}
          on:click|stopPropagation
          class="w-full px-2 py-1 border border-blue-500 rounded text-sm focus:outline-none"
          autofocus
        />
      {:else}
        <span class="font-medium text-slate-700 truncate block">{folder.displayName}</span>
      {/if}
    </div>

    <span class="text-xs text-slate-400 whitespace-nowrap">
      {folder.tabs.length}개 탭
    </span>

    <!-- 액션 버튼들 -->
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div class="flex items-center gap-1" on:click|stopPropagation>
      {#if isEditing}
        <button
          on:click={saveEdit}
          class="p-1.5 hover:bg-green-100 rounded transition-colors"
          title="저장"
        >
          <Check size={16} class="text-green-600" />
        </button>
        <button
          on:click={cancelEdit}
          class="p-1.5 hover:bg-slate-100 rounded transition-colors"
          title="취소"
        >
          <X size={16} class="text-slate-500" />
        </button>
      {:else}
        <button
          on:click={startEdit}
          class="p-1.5 hover:bg-slate-100 rounded transition-colors"
          title="이름 수정"
        >
          <Pencil size={16} class="text-slate-500" />
        </button>
        <div class="relative">
          <button
            on:click={toggleSyncMenu}
            class="p-1.5 hover:bg-green-100 rounded transition-colors"
            title="현재 탭으로 동기화"
          >
            <RefreshCw size={16} class="text-green-600" />
          </button>
          {#if showSyncMenu}
            <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
            <div
              class="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 min-w-[140px]"
              on:mouseleave={closeSyncMenu}
            >
              <button
                on:click={handleSyncReplace}
                class="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 rounded-t-lg"
              >
                교체하기
              </button>
              <button
                on:click={handleSyncMerge}
                class="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 rounded-b-lg border-t border-slate-100"
              >
                추가하기
              </button>
            </div>
          {/if}
        </div>
        <button
          on:click={openLinkModal}
          class="p-1.5 hover:bg-green-100 rounded transition-colors"
          title="도메인 연결"
        >
          <Link2 size={16} class="text-green-600" />
        </button>
        <button
          on:click={openExtractModal}
          class="p-1.5 hover:bg-purple-100 rounded transition-colors"
          title="도메인별 분리"
        >
          <Scissors size={16} class="text-purple-500" />
        </button>
        <button
          on:click={handleOpenAll}
          class="p-1.5 hover:bg-blue-100 rounded transition-colors"
          title="모든 탭 열기"
        >
          <ExternalLink size={16} class="text-blue-500" />
        </button>
        <button
          on:click={handleDelete}
          class="p-1.5 hover:bg-red-100 rounded transition-colors"
          title="폴더 삭제"
        >
          <Trash2 size={16} class="text-red-500" />
        </button>
      {/if}
    </div>
  </button>

  <!-- 탭 목록 -->
  {#if isOpen}
    <div class="border-t border-slate-100">
      {#each folder.tabs as tab (tab.id)}
        <TabItem {tab} folderId={folder.id} />
      {/each}
    </div>
  {/if}
</div>

<!-- 도메인 추출 모달 -->
{#if showExtractModal}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    on:click={closeExtractModal}
  >
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 overflow-hidden"
      on:click|stopPropagation
    >
      <div class="px-4 py-3 border-b border-slate-200">
        <h3 class="font-semibold text-slate-800">도메인별 분리</h3>
        <p class="text-xs text-slate-500 mt-1">입력한 도메인과 일치하는 탭을 새 폴더로 이동합니다</p>
      </div>

      <div class="p-4">
        <label for="extract-domain-input" class="block text-sm text-slate-600 mb-2">
          도메인 또는 키워드 입력
        </label>
        <input
          id="extract-domain-input"
          type="text"
          bind:value={extractDomain}
          on:keydown={handleExtractKeydown}
          placeholder="예: youtube.com, naver"
          class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
        />
        <p class="text-xs text-slate-400 mt-2">
          현재 폴더: {folder.tabs.length}개 탭
        </p>
      </div>

      <div class="px-4 py-3 bg-slate-50 flex justify-end gap-2">
        <button
          on:click={closeExtractModal}
          class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
        >
          취소
        </button>
        <button
          on:click={handleExtract}
          disabled={!extractDomain.trim() || isExtracting}
          class="px-4 py-2 text-sm bg-purple-500 hover:bg-purple-600 disabled:bg-purple-300 text-white rounded-lg transition-colors"
        >
          {isExtracting ? '처리 중...' : '분리하기'}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- 도메인 연결 모달 -->
{#if showLinkModal}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div
    class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    on:click={closeLinkModal}
  >
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div
      class="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4 overflow-hidden"
      on:click|stopPropagation
    >
      <div class="px-4 py-3 border-b border-slate-200">
        <h3 class="font-semibold text-slate-800">도메인 연결</h3>
        <p class="text-xs text-slate-500 mt-1">이 폴더에 도메인을 연결하면 스마트 저장 시 자동 분류됩니다</p>
      </div>

      <div class="p-4">
        <label for="link-domain-input" class="block text-sm text-slate-600 mb-2">
          연결할 도메인 입력
        </label>
        <input
          id="link-domain-input"
          type="text"
          bind:value={linkDomain}
          on:keydown={handleLinkKeydown}
          placeholder="예: youtube.com"
          class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-blue-500"
        />
        <p class="text-xs text-slate-400 mt-2">
          대상 폴더: {folder.displayName}
        </p>
      </div>

      <div class="px-4 py-3 bg-slate-50 flex justify-end gap-2">
        <button
          on:click={closeLinkModal}
          class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
        >
          취소
        </button>
        <button
          on:click={handleLink}
          disabled={!linkDomain.trim() || isLinking}
          class="px-4 py-2 text-sm bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white rounded-lg transition-colors"
        >
          {isLinking ? '처리 중...' : '연결하기'}
        </button>
      </div>
    </div>
  </div>
{/if}
