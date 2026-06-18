<script lang="ts">
  /** RampLogo.svelte — inline SVG wordmark (ramp wedge + "ramp") for the HUD. */
  let { size = 34, color = '#d6fb51' }: { size?: number; color?: string } = $props();
</script>

<svg
  height={size}
  viewBox="0 0 220 64"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  role="img"
  aria-label="Ramp"
>
  <!-- ramp wedge mark -->
  <path d="M6 56 L46 56 L46 16 Z" fill={color} />
  <!-- wordmark -->
  <text
    x="62"
    y="50"
    font-family="Arial, Helvetica, sans-serif"
    font-weight="900"
    font-size="52"
    fill={color}>ramp</text
  >
</svg>
