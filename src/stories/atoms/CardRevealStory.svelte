<script lang="ts">
    import Card from "../../components/atoms/Card.svelte";
    import Heading from "../../components/atoms/Heading.svelte";
    import Text from "../../components/atoms/Text.svelte";

    let { size = "sm" }: { size?: "sm" | "md" | "lg" } = $props();

    const effects = ["rise", "fade", "scale"] as const;
</script>

<div class="flex flex-col gap-6">
    <!-- Once, when the story is drawn: 70ms apart. -->
    <div class="grid gap-3 sm:grid-cols-3">
        {#each effects as effect, index (effect)}
            <Card reveal={effect} revealOn="load" revealIndex={index} {size}>
                <Heading level={3} text={effect} />
                <Text tone="description">Arrives on load</Text>
            </Card>
        {/each}
    </div>

    <Text tone="description">Scroll down: the next cards arrive as they come into view.</Text>
    <div class="h-[110vh]" aria-hidden="true"></div>

    <div class="grid gap-3 sm:grid-cols-3">
        {#each effects as effect, index (effect)}
            <Card reveal={effect} revealIndex={index} {size}>
                <Heading level={3} text={effect} />
                <Text tone="description">Arrives on scroll</Text>
            </Card>
        {/each}
    </div>
    <div class="h-[60vh]" aria-hidden="true"></div>
</div>
