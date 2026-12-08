<script lang="ts">
    import Breadcrumbs from "../../components/molecules/Breadcrumbs.svelte";

    interface Props {
        /** How many levels the trail has, 1 to 8. */
        levels?: number;
        /** The most levels drawn at once; 0 never collapses. */
        maxItems?: number;
        /** Make the current page a link as well. */
        linkCurrent?: boolean;
        /** A label long enough to need wrapping, on the second level. */
        longLabel?: boolean;
        /** Swedish strings and labels. */
        swedish?: boolean;
        /** Width of the box around the trail, in px. */
        frameWidth?: number;
    }

    let {
        levels = 6,
        maxItems = 4,
        linkCurrent = false,
        longLabel = false,
        swedish = false,
        frameWidth = 640,
    }: Props = $props();

    const english = ["Home", "Shop", "Clothes", "Jackets", "Winter", "Parkas", "Down parkas", "Long hoods"];
    const svenska = ["Hem", "Butik", "Kläder", "Jackor", "Vinter", "Parkas", "Dunparkas", "Långa huvor"];

    const items = $derived(
        (swedish ? svenska : english).slice(0, Math.max(1, Math.min(8, levels))).map((label, index, all) => ({
            label:
                longLabel && index === 1
                    ? `${label}: a category whose name is too long for one line on a small phone`
                    : label,
            // Hashes, so the story stays where it is.
            href: index === all.length - 1 && !linkCurrent ? undefined : `#level-${index}`,
        })),
    );
</script>

<div style:width="min(100%, {frameWidth}px)">
    <Breadcrumbs
        {items}
        {maxItems}
        {linkCurrent}
        label={swedish ? "Sökväg" : "Product path"}
        strings={swedish ? { showAll: (hidden) => `Visa alla nivåer, ${hidden} dolda` } : undefined}
    />
</div>
