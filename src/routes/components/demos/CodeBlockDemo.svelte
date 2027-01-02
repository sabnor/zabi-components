<script lang="ts">
    import CodeBlock from "../../../components/atoms/CodeBlock.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    const sample = "function example() {\n  return 'Hello';\n}";
    // What a highlighter of your own would return: text that is already escaped, in elements.
    const highlightedHtml =
        '<span class="text-link">const</span> greeting: <span class="text-link">string</span> = <span class="text-success-text">"Hello"</span>;';
</script>

{#if exampleIndex === 0}
    <CodeBlock code="console.log('Hello World');" language="javascript" />
{:else if exampleIndex === 1}
    <CodeBlock code={sample} language="javascript" showCopyButton={false} />
{:else if exampleIndex === 2}
    <CodeBlock compact code="npm install zabi-components" language="bash" />
{:else if exampleIndex === 3}
    <CodeBlock trustHtml code={highlightedHtml} language="typescript" />
{/if}
