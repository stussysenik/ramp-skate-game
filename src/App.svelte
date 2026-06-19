<script lang="ts">
  /**
   * App.svelte — the root + Ramp Olympics router.
   *
   * The app opens on the Olympics picker (HTML only — no three.js, no game code).
   * Selecting an event lazily loads the WebGL stage AND that mode's Scene/Hud
   * chunks, then mounts only that mode; every other mode stays unloaded. A
   * persistent "back to olympics" chip (inside the stage) returns to the picker.
   * Because three.js, Threlte, and the per-mode sims all live behind lazy imports,
   * the front door loads instantly.
   *
   * INPUT PHILOSOPHY (skate): the game is *always listening*. There is no "click
   * here to focus" step — every physical keystroke on the window is routed
   * straight into skate's single `key()` entry point, which decides what it means
   * based on the phase (start → play → type your name). The HUD's hidden field
   * exists only to summon the mobile soft-keyboard; its keystrokes are ignored
   * here to avoid double-counting (they flow through the HUD's own input handler).
   * The hardware-keyboard route is gated to skate — future modes own their input.
   */
  import type { Component } from 'svelte';
  import type { GameMode } from './lib/modes/registry';
  import ModePicker from './lib/ui/ModePicker.svelte';

  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1);

  type StageProps = { Scene: Component; Hud: Component; dpr: number; onback: () => void };

  // The active mode plus the lazily-loaded stage + Scene/Hud chunks. Everything
  // 3D (Threlte, three.js, the per-mode sims) is fetched only on selection.
  let activeMode = $state<GameMode | null>(null);
  let Stage = $state<Component<StageProps> | null>(null);
  let activeScene = $state<Component | null>(null);
  let activeHud = $state<Component | null>(null);
  // Skate's keyboard router needs the skate store; loaded lazily with skate mode.
  let skate = $state<{ key: (k: string) => void } | null>(null);

  async function selectMode(mode: GameMode) {
    activeMode = mode;
    const [stage, scene, hud] = await Promise.all([
      import('./lib/ui/ModeStage.svelte'),
      mode.Scene(),
      mode.Hud(),
    ]);
    if (mode.id === 'skate') skate = (await import('./lib/game/store.svelte')).game;
    // compare by id: activeMode is a $state proxy, so `!== mode` (the raw object)
    // is always true — guard on the stable id instead (user backed out / switched)
    if (activeMode?.id !== mode.id) return;
    Stage = stage.default;
    activeScene = scene.default;
    activeHud = hud.default;
  }

  function exitMode() {
    activeMode = null;
    activeScene = null;
    activeHud = null;
  }

  function onKeydown(e: KeyboardEvent) {
    // Hardware keyboard is the skate input path; other modes own their own input.
    if (activeMode?.id !== 'skate' || !skate) return;
    // Let the HUD's hidden input own its own keystrokes (soft keyboard path).
    if (e.target instanceof HTMLElement && e.target.classList.contains('hidden-input')) return;
    // Don't hijack browser shortcuts.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter' || e.key === 'Backspace' || e.key === ' ' || e.key.length === 1) {
      e.preventDefault();
      skate.key(e.key);
    }
  }
</script>

<svelte:window onkeydown={onKeydown} />

<main class="stage" class:in-mode={activeMode}>
  {#if activeMode && Stage && activeScene && activeHud}
    {@const StageC = Stage}
    <StageC Scene={activeScene} Hud={activeHud} {dpr} onback={exitMode} />
  {:else if activeMode}
    <!-- brief stage/scene chunk load -->
    <div class="screen"><div class="loading">loading…</div></div>
  {:else}
    <ModePicker onpick={selectMode} />
  {/if}
</main>
