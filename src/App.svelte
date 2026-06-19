<script lang="ts">
  /**
   * App.svelte — the arcade shell. It is deliberately tiny: it only decides
   * WHICH frame of the journey is on screen (home → a game → home) and lets each
   * cartridge own its own world and inputs. One transition wrapper keeps every
   * hand-off composed as a single moving picture rather than three screens that
   * each animate on their own terms.
   */
  import { arcade } from './lib/shell/arcade.svelte';
  import Home from './lib/shell/Home.svelte';
  import SkateGame from './lib/skate/SkateGame.svelte';
  import BasketballGame from './lib/bball/BasketballGame.svelte';
  import SoundToggle from './lib/shell/SoundToggle.svelte';
</script>

{#key arcade.view}
  <div class="view">
    {#if arcade.view === 'home'}
      <Home />
    {:else if arcade.view === 'skate'}
      <SkateGame />
    {:else if arcade.view === 'hoops'}
      <BasketballGame />
    {/if}
  </div>
{/key}

<!-- The arcade's one sound control: mounted outside the view so it's the same
     always-accessible button everywhere. -->
<SoundToggle />
