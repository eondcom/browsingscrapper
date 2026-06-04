<script lang="ts">
  import { onMount } from 'svelte';
  import { loadFolders, filteredFolders, isLoading, searchQuery, openModalState, closeOpenModal } from '../lib/stores/folders';
  import Header from '../lib/components/Header.svelte';
  import SearchBar from '../lib/components/SearchBar.svelte';
  import FolderList from '../lib/components/FolderList.svelte';
  import OpenConfirmModal from '../lib/components/OpenConfirmModal.svelte';

  onMount(() => {
    loadFolders();
  });
</script>

<div class="app-container">
  <Header />

  <main class="px-4 pb-4">
    <SearchBar />

    {#if $isLoading}
      <div class="flex items-center justify-center py-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    {:else if $filteredFolders.length === 0}
      <div class="text-center py-12">
        <div class="text-slate-400 mb-2">
          {#if $searchQuery}
            <p>검색 결과가 없습니다</p>
          {:else}
            <p>저장된 탭이 없습니다</p>
            <p class="text-sm mt-1">상단 버튼을 눌러 현재 탭을 스크랩하세요</p>
          {/if}
        </div>
      </div>
    {:else}
      <FolderList folders={$filteredFolders} />
    {/if}
  </main>

  <!-- 열기 확인 모달 -->
  <OpenConfirmModal
    isOpen={$openModalState.isOpen}
    tabs={$openModalState.tabs}
    singleTab={$openModalState.singleTab}
    onClose={closeOpenModal}
  />
</div>
