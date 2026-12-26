<script lang="ts">
    import ListItem from "../../src/components/atoms/ListItem.svelte";

    /** A row with markup of its own for the label and the description, for tests/list-item-content.test.ts. */
    interface Props {
        kind: "button" | "link" | "plain";
        parts?: "both" | "label" | "description";
        live?: boolean;
        count?: number;
        pressed?: boolean;
        unavailable?: boolean;
    }

    let { kind, parts = "both", live = false, count = 2, pressed, unavailable = false }: Props = $props();

    const item = $derived({ id: "mira", label: "Plain label", href: kind === "link" ? "/mira" : undefined, unavailable });
</script>

{#snippet label()}<bdi translate="no">Mira</bdi> sent a photo{/snippet}
{#snippet description()}<strong>{count} new</strong> today{/snippet}

<ListItem
    {item}
    {pressed}
    descriptionLive={live}
    labelContent={parts === "description" ? undefined : label}
    descriptionContent={parts === "label" ? undefined : description}
    onclick={kind === "button" ? () => {} : undefined}
    data-testid="row"
/>
