<script lang="ts">
  import { X, ExternalLink, Layers, AlertTriangle, Maximize2 } from 'lucide-svelte';
  import type { ScrapedTab } from '../types';
  import { openTab, openTabsInBackground, openTabsInNewWindow } from '../utils/tabs';

  export let isOpen = false;
  export let tabs: ScrapedTab[] = [];
  export let singleTab: ScrapedTab | null = null;
  export let onClose: () => void;

  const THRESHOLD = 5; // 이 개수 이상이면 새 창 권장

  function openInNewTab() {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html') });
    window.close();
  }

  $: targetTabs = singleTab ? [singleTab] : tabs;
  $: count = targetTabs.length;
  $: isMany = count >= THRESHOLD;

  async function handleOpenBackground() {
    const urls = targetTabs.map(t => t.url);
    await openTabsInBackground(urls);
    onClose();
  }

  async function handleOpenNewWindow() {
    const urls = targetTabs.map(t => t.url);
    await openTabsInNewWindow(urls);
    onClose();
  }

  async function handleOpenCurrent() {
    if (singleTab) {
      await openTab(singleTab.url, 'current');
    }
    onClose();
  }
</script>

{#if isOpen}
  <div class="fixed inset-0 bg-black/30 z-40 flex items-center justify-center p-4">
    <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden">
      <!-- 헤더 -->
      <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200">
        <div class="flex items-center gap-2">
          <ExternalLink size={18} class="text-blue-500" />
          <h2 class="font-semibold text-slate-800">탭 열기</h2>
        </div>
        <button on:click={onClose} class="p-1 hover:bg-slate-100 rounded">
          <X size={18} class="text-slate-500" />
        </button>
      </div>

      <!-- 본문 -->
      <div class="p-4">
        <p class="text-sm text-slate-700 mb-4">
          <strong class="text-blue-600">{count}개</strong> 탭을 열려고 합니다.
        </p>

        {#if isMany}
          <div class="flex items-start gap-2 p-3 bg-amber-50 rounded-lg mb-4">
            <AlertTriangle size={18} class="text-amber-500 flex-shrink-0 mt-0.5" />
            <p class="text-xs text-amber-700">
              탭이 많습니다. 브라우저 부하를 줄이려면 <strong>별도 창</strong>으로 여는 것을 권장합니다.
            </p>
          </div>
        {/if}

        <div class="space-y-2">
          {#if singleTab}
            <button
              on:click={handleOpenCurrent}
              class="w-full flex items-center gap-3 px-4 py-3 border border-slate-200 rounded-lg hover:bg-slate-50 text-left"
            >
              <ExternalLink size={18} class="text-slate-500" />
              <div>
                <p class="text-sm font-medium text-slate-700">현재 탭에서 열기</p>
                <p class="text-xs text-slate-400">지금 보고 있는 탭을 대체합니다</p>
              </div>
            </button>
          {/if}

          <button
            on:click={handleOpenBackground}
            class="w-full flex items-center gap-3 px-4 py-3 border border-slate-200 rounded-lg hover:bg-slate-50 text-left"
          >
            <Layers size={18} class="text-slate-500" />
            <div>
              <p class="text-sm font-medium text-slate-700">현재 창에 열기</p>
              <p class="text-xs text-slate-400">백그라운드 탭으로 추가됩니다</p>
            </div>
          </button>

          <button
            on:click={handleOpenNewWindow}
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left {isMany ? 'bg-blue-500 hover:bg-blue-600 text-white' : 'border border-slate-200 hover:bg-slate-50'}"
          >
            <ExternalLink size={18} class={isMany ? 'text-white' : 'text-slate-500'} />
            <div>
              <p class="text-sm font-medium {isMany ? 'text-white' : 'text-slate-700'}">별도 창으로 열기</p>
              <p class="text-xs {isMany ? 'text-blue-100' : 'text-slate-400'}">새 창에서 모든 탭을 엽니다 {isMany ? '(권장)' : ''}</p>
            </div>
          </button>
        </div>
      </div>

      <!-- 푸터 -->
      <div class="px-4 py-3 border-t border-slate-200 bg-slate-50">
        <button
          on:click={onClose}
          class="w-full px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg"
        >
          취소
        </button>
      </div>
    </div>
  </div>
{/if}
