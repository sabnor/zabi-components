<script lang="ts">
    import { withoutRemovedProps } from "../util/removed-props.js";
    import { cn } from "../util/cn.js";

    interface Props {
        src: string;
        alt?: string;
        width?: number | string;
        height?: number | string;
        class?: string;
    }

    let {
        src,
        alt = "",
        width = "100%",
        height = "auto",
        class: className = "",
        children,
        ...restProps
    }: Props & { children?: any } = $props();

    // Unknown props for the DOM, without the names 10.0 removed.
    const domProps = $derived(withoutRemovedProps("OptimizedImage", restProps));

</script>

<img
    {src}
    {alt}
    class={cn("w-full h-auto object-cover", className)}
    style="width: {typeof width === 'number'
        ? width + 'px'
        : width}; height: {typeof height === 'number'
        ? height + 'px'
        : height};"
    loading="lazy"
    {...domProps}
/>
