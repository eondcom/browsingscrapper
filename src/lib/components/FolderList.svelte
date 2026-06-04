<script lang="ts">
  import type { TabFolder } from '../types';
  import FolderItem from './FolderItem.svelte';

  export let folders: TabFolder[];
</script>

<div class="space-y-3">
  {#each folders as folder (folder.id)}
    <FolderItem {folder} />
  {/each}
</div>
