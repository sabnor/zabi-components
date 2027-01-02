<script lang="ts">
    import Stat from "../../../components/atoms/Stat.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();
</script>

<Stat value="4" unit="av 19" label="pubar besökta" size="lg" />
