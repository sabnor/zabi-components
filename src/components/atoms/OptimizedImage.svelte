<script lang="ts">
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
        class: classAttr = "",
        children,
        ...restProps
    } = $props<Props & { children?: any }>();

    const className = $derived(classAttr.trim());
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
    {...restProps}
/>
