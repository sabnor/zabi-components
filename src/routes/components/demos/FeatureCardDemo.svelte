<script lang="ts">
    import ShieldCheck from "@lucide/svelte/icons/shield-check";
    import FeatureCard from "../../../components/atoms/FeatureCard.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <FeatureCard title="Fast performance" description="Lightning fast loading times." />
{:else if exampleIndex === 1}
    <FeatureCard icon={ShieldCheck} title="Secure" description="End-to-end encryption." />
{/if}
