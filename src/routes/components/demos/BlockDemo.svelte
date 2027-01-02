<script lang="ts">
    import Block from "../../../components/atoms/Block.svelte";
    import Button from "../../../components/atoms/Button.svelte";
    import Heading from "../../../components/atoms/Heading.svelte";
    import Text from "../../../components/atoms/Text.svelte";
    import type { DemoRendererProps } from "./types";

    // One example, so the index is not read.
    const _props: DemoRendererProps = $props();
</script>

<div class="w-full">
    <Block as="section" tone="brand" aria-labelledby="block-demo-offer">
        <div class="flex flex-col items-start gap-4">
            <Heading id="block-demo-offer" level={3} text="Join the club" tone="inherit" />
            <Button variant="outline" href="#block-demo-terms" text="Join" />
        </div>
    </Block>
    <Block tone="tint" id="block-demo-terms" class="scroll-mt-24">
        <Text>Members get the summer league schedule a week early.</Text>
    </Block>
</div>
