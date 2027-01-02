<script lang="ts">
    /**
     * The wordmark. The letters take the text colour, the dot the brand. It is a
     * drawing only: the name for a screen reader is beside it, in the link.
     * The letters' box is centred on their x-height (30 to 68), so the word
     * sits level with the controls of a bar and not with its two tall parts.
     */
    let { class: className = "h-8" }: { class?: string } = $props();
</script>

<svg viewBox="0 3 184 92" class={className} aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9.500 30H35.500C39.800 30 40.400 33.800 37 35.800C24 43 14.500 51 9.600 63C8.400 66 9.400 68 12.500 68H40" />
        <circle cx="73" cy="49" r="19" />
        <path d="M92 49V68M113.5 8V49" />
        <circle cx="132.5" cy="49" r="19" />
        <path d="M171 32V68" />
    </g>
    <circle cx="171" cy="12" r="7.6" class="dot" />
</svg>

<style>
    .dot {
        fill: var(--color-primary);
    }

    @media (forced-colors: active) {
        .dot {
            fill: currentColor;
        }
    }
</style>
