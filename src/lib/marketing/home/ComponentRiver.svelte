<script lang="ts">
    import Avatar from "../../../components/atoms/Avatar.svelte";
    import Badge from "../../../components/atoms/Badge.svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import Checkbox from "../../../components/atoms/Checkbox.svelte";
    import Chip from "../../../components/atoms/Chip.svelte";
    import Progress from "../../../components/atoms/Progress.svelte";
    import Rating from "../../../components/atoms/Rating.svelte";
    import Slider from "../../../components/atoms/Slider.svelte";
    import Sparkline from "../../../components/atoms/Sparkline.svelte";
    import Toggle from "../../../components/atoms/Toggle.svelte";
    import AvatarGroup from "../../../components/molecules/AvatarGroup.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";

    /*
     * Two rows of real components that slide against each other as the page
     * scrolls (`m-river` in motion.css). It is a picture of the library, drawn
     * with the library: it follows the brand menu and dark mode like the rest
     * of the page.
     *
     * The whole band is `inert` and hidden from assistive technology. Nothing
     * in it can be focused or pressed, and every component in it is a link in
     * the list further down the page. Each row is rendered twice so it is
     * wider than any screen plus the distance it travels.
     */

    const people = [
        { name: "Ada Lovelace" },
        { name: "Grace Hopper" },
        { name: "Alan Turing" },
        { name: "Edsger Dijkstra" },
        { name: "Barbara Liskov" },
    ];

    const copies = [0, 1];
</script>

<div class="river" aria-hidden="true" inert data-testid="component-river">
    <div class="row m-river" style="--river-from: 0%; --river-to: -14%">
        {#each copies as copy (copy)}
            <div class="set">
                <Button variant="primary" size="sm">Save changes</Button>
                <Badge variant="success" text="Published" />
                <div class="w-44"><Toggle label="Notifications" checked /></div>
                <Chip selected>Design</Chip>
                <Avatar name="Ada Lovelace" />
                <Rating label="Rating" hideLabel value={4} readonly size="sm" />
                <div class="w-40"><Progress label="Upload" value={64} size="sm" /></div>
                <Button variant="secondary" size="sm">Cancel</Button>
                <Badge variant="brand" text="New" />
                <Checkbox label="Remember me" checked />
                <Chip>Research</Chip>
                <Button variant="tonal" size="sm">Add filter</Button>
            </div>
        {/each}
    </div>
    <div class="row m-river" style="--river-from: -14%; --river-to: 0%">
        {#each copies as copy (copy)}
            <div class="set">
                <SegmentedControl
                    aria-label="View"
                    fullWidth={false}
                    size="sm"
                    value="board"
                    options={[
                        { value: "list", label: "List" },
                        { value: "board", label: "Board" },
                        { value: "calendar", label: "Calendar" },
                    ]}
                />
                <Badge variant="warning" text="Needs review" />
                <div class="w-40"><Slider label="Volume" hideLabel value={62} /></div>
                <AvatarGroup {people} max={4} size="sm" label="Team" />
                <Button variant="outline" size="sm">Export</Button>
                <Chip selected>Svelte 5</Chip>
                <Sparkline points={[3, 5, 4, 7, 6, 9, 8, 12]} label="Trend" class="h-8 w-24" />
                <div class="w-36"><Toggle label="Dark mode" /></div>
                <Badge variant="info" text="Beta" />
                <Button variant="ghost" size="sm">Undo</Button>
                <Checkbox label="Notify the team" />
                <Badge variant="error" text="2 errors" />
            </div>
        {/each}
    </div>
</div>

<style>
    /* `clip`, not `hidden`: a hidden box is a scroll container, and the rows'
       view timelines would then follow it instead of the page. */
    .river {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        padding-block: 2rem;
        overflow-x: clip;
        user-select: none;
        /* Rows fade out at the edges of the screen instead of being cut. */
        mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
    }

    .row {
        display: flex;
        width: max-content;
        gap: 1.5rem;
    }

    .set {
        display: flex;
        align-items: center;
        gap: 1.5rem;
    }

    .set > :global(*) {
        flex-shrink: 0;
    }

    @media (forced-colors: active) {
        .river {
            mask-image: none;
        }
    }
</style>
