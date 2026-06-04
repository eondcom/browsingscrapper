<script lang="ts">
  import { Search, ArrowUpDown, Folder, FileText } from 'lucide-svelte';
  import { searchQuery, settings, updateSortOption, toggleSortOrder, folders } from '../stores/folders';
  import type { SortOption } from '../types';

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'date', label: '날짜순' },
    { value: 'title', label: '제목순' },
    { value: 'url', label: 'URL순' },
  ];

  function handleSortChange(e: Event) {
    const target = e.target as HTMLSelectElement;
    updateSortOption(target.value as SortOption);
  }

  $: folderCount = $folders.length;
  $: tabCount = $folders.reduce((sum, f) => sum + f.tabs.length, 0);
</script>

<div class="my-3 space-y-2">
  <!-- 통계 표시 -->
  <div class="flex items-center gap-4 text-xs text-slate-500">
    <div class="flex items-center gap-1">
      <Folder size={14} />
      <span>{folderCount}개 폴더</span>
    </div>
    <div class="flex items-center gap-1">
      <FileText size={14} />
      <span>{tabCount}개 탭</span>
    </div>
  </div>

  <!-- 검색 및 정렬 -->
  <div class="flex gap-2">
    <div class="flex-1 relative">
      <Search size={16} class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        placeholder="제목, URL 검색..."
        bind:value={$searchQuery}
        class="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>

    <select
      value={$settings.sortBy}
      on:change={handleSortChange}
      class="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {#each sortOptions as option}
        <option value={option.value}>{option.label}</option>
      {/each}
    </select>

    <button
      on:click={toggleSortOrder}
      class="px-2 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
      title={$settings.sortOrder === 'asc' ? '오름차순' : '내림차순'}
    >
      <ArrowUpDown size={18} class="text-slate-600 {$settings.sortOrder === 'asc' ? 'rotate-180' : ''}" />
    </button>
  </div>
</div>
