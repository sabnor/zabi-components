<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { mergeStrings } from "../util/ready-made-strings.js";
    import { zabiStringsFor } from "../util/zabi-strings.js";
    import CodeBlock from "../atoms/CodeBlock.svelte";
    import Card from "../atoms/Card.svelte";
    import CardHeader from "../atoms/CardHeader.svelte";
    import CardContent from "../atoms/CardContent.svelte";
    import { cn } from "../util/cn.js";
    import {
        DEFAULT_COMPONENT_DEMO_STRINGS,
        type ComponentDemoStrings,
    } from "../util/ready-made-strings.js";

    interface Props {
        title: string;
        description?: string;
        code: string;
        language?: string;
        /** The words of the switch between the preview and the code. */
        strings?: Partial<ComponentDemoStrings>;
        class?: string;
    }

    let {
        title,
        description = "",
        code,
        language = "svelte",
        strings,
        class: classAttr = "",
        children,
        ...restProps
    }: Props & { children?: any } = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("ComponentDemo", restProps));

    const className = $derived(cn(classAttr));

    let showCode = $state(false);

    const provided = zabiStringsFor("componentDemo");
    const text = $derived(mergeStrings(DEFAULT_COMPONENT_DEMO_STRINGS, provided(), (strings as Partial<ComponentDemoStrings> | undefined)));
</script>

<div class="relative">
    <Card
        size="lg"
        fullWidth={true}
        class="overflow-visible max-sm:p-4 {className}"
        {...domProps}
    >
        <!-- Room at the right for the Code button, which is drawn over the header's corner:
             a title as wide as the card would run under it. -->
        <CardHeader {title} {description} class="[&_:is(h1,h2,h3)]:pr-24" />
        <CardContent>
            <button
                onclick={() => (showCode = !showCode)}
                class="absolute top-1.5 right-1 z-10 sm:top-6.5 sm:right-5 flex cursor-pointer items-center gap-2 rounded-control px-3 py-2 pointer-coarse:min-h-11 text-sm text-description transition-colors duration-(--duration-moderate) hover:bg-surface-hover hover:text-body active:bg-surface-active"
                aria-label={showCode ? text.showPreview : text.showCode}
            >
                {#if showCode}
                    <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                    </svg>
                    {text.preview}
                {:else}
                    <svg
                        class="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                        />
                    </svg>
                    {text.code}
                {/if}
            </button>

            {#if showCode}
                <CodeBlock {code} {language} />
            {:else}
                <div class="min-h-[100px] w-full min-w-0 py-4" data-demo-preview>
                    {@render children?.()}
                </div>
            {/if}
        </CardContent>
    </Card>
</div>
