<script lang="ts">
  import { ExternalLink, Trash2, Globe, GripVertical } from 'lucide-svelte';
  import type { ScrapedTab } from '../types';
  import { deleteTabAction, showOpenModalSingle } from '../stores/folders';

  export let tab: ScrapedTab;
  export let folderId: string;

  function handleOpen() {
    showOpenModalSingle(tab);
  }

  async function handleDelete(e: Event) {
    e.stopPropagation();
    await deleteTabAction(folderId, tab.id);
  }

  function getDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

  function handleDragStart(e: DragEvent) {
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify({
        tabId: tab.id,
        sourceFolderId: folderId
      }));
    }
  }
</script>

<div
  class="flex items-center gap-2 px-4 py-2.5 hover:bg-slate-50 border-b border-slate-50 last:border-b-0 group cursor-grab active:cursor-grabbing"
  draggable="true"
  on:dragstart={handleDragStart}
>
  <!-- 드래그 핸들 -->
  <GripVertical size={14} class="text-slate-300 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />

  <!-- 파비콘 -->
  {#if tab.favicon}
    <img src={tab.favicon} alt="" class="w-4 h-4 flex-shrink-0" />
  {:else}
    <Globe size={16} class="text-slate-400 flex-shrink-0" />
  {/if}

  <!-- 탭 정보 -->
  <button
    on:click={handleOpen}
    class="flex-1 min-w-0 text-left"
  >
    <div class="text-sm text-slate-700 truncate">{tab.title}</div>
    <div class="text-xs text-slate-400 truncate">{getDomain(tab.url)}</div>
  </button>

  <!-- 액션 버튼 -->
  <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
    <button
      on:click={handleOpen}
      class="p-1.5 hover:bg-blue-100 rounded transition-colors"
      title="탭 열기"
    >
      <ExternalLink size={14} class="text-blue-500" />
    </button>
    <button
      on:click={handleDelete}
      class="p-1.5 hover:bg-red-100 rounded transition-colors"
      title="탭 삭제"
    >
      <Trash2 size={14} class="text-red-500" />
    </button>
  </div>
</div>
