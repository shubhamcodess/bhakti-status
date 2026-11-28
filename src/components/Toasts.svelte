<script lang="ts">
  import { toasts, dismiss } from '../lib/toast.svelte';
</script>

<div class="stack" aria-live="polite">
  {#each toasts.list as t (t.id)}
    <button class="toast glass {t.kind}" onclick={() => dismiss(t.id)}>
      <span class="dot" aria-hidden="true">{t.kind === 'success' ? '✓' : t.kind === 'error' ? '!' : 'i'}</span>
      <span>{t.text}</span>
    </button>
  {/each}
</div>

<style>
  .stack {
    position: fixed; z-index: 50; left: 0; right: 0; top: calc(var(--safe-t) + var(--s-3));
    display: flex; flex-direction: column; align-items: center; gap: var(--s-2); padding: 0 var(--s-4); pointer-events: none;
  }
  .toast {
    pointer-events: auto; display: flex; align-items: center; gap: var(--s-3);
    min-height: var(--tap); max-width: 440px; width: 100%; padding: var(--s-2) var(--s-4);
    border-radius: var(--r-2); text-align: left; animation: drop 0.25s ease;
  }
  .dot {
    flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
    font-weight: 800; background: rgba(255, 255, 255, 0.2);
  }
  .success .dot { background: var(--green); color: var(--green-ink); }
  .error .dot { background: var(--danger); color: #4a0d08; }
  .info .dot { background: var(--gold); color: #4a2a00; }
  @keyframes drop { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: none; } }
</style>
