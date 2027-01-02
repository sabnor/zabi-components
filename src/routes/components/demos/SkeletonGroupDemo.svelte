<script lang="ts">
    import Skeleton from "../../../components/atoms/Skeleton.svelte";
    import SkeletonGroup from "../../../components/atoms/SkeletonGroup.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();
</script>

<SkeletonGroup aria-label="Loading profile" class="w-full space-y-4">
    <Skeleton variant="circle" />
    <Skeleton lines={3} />
</SkeletonGroup>
