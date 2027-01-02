<script lang="ts">
    import Check from "@lucide/svelte/icons/check";
    import { ACCENTS } from "./brand-accents";
    import { brand } from "./brand-state.svelte";
    import { generateId } from "../../components/util/ssr-safe.js";

    /**
     * The looks as a row of choices on the page itself. It sets the same state
     * as the menu in the top bar, so the whole site changes, this included.
     */
    interface Props {
        legend?: string;
        class?: string;
    }

    let { legend = "Try a look", class: className = "" }: Props = $props();

    const name = generateId("look");
</script>

<!-- Radios, so the arrow keys and the group semantics are the browser's. -->
<fieldset class="m-0 min-w-0 border-0 p-0 {className}" data-testid="look-picker">
    <legend class="mb-2 p-0 text-sm font-medium text-headline">{legend}</legend>
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each ACCENTS as item (item.id)}
            <label
                class="relative flex min-h-14 min-w-0 cursor-pointer flex-col justify-center rounded-control border border-border bg-card px-3 py-2 text-sm text-body transition-colors has-[:checked]:border-brand-solid has-[:checked]:text-headline has-[:checked]:inset-ring has-[:checked]:inset-ring-brand-solid has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus-ring hover:bg-surface-hover"
            >
                <input
                    type="radio"
                    {name}
                    class="sr-only"
                    value={item.id}
                    checked={item.id === brand.accent}
                    onchange={() => (brand.accent = item.id)}
                />
                <span class="flex items-center gap-2 font-semibold">
                    <span
                        class="size-3 shrink-0"
                        style="background: {item.swatch}; border-radius: {item.corner}"
                        aria-hidden="true"
                    ></span>
                    <span class="min-w-0 flex-1 truncate">{item.label}</span>
                    {#if item.id === brand.accent}
                        <Check size={14} aria-hidden="true" class="shrink-0 text-link" />
                    {/if}
                </span>
                <span class="mt-0.5 text-xs text-description">{item.summary}</span>
            </label>
        {/each}
    </div>
</fieldset>
