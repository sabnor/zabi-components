<script lang="ts">
    import Circle from "@lucide/svelte/icons/circle";
    import CircleCheck from "@lucide/svelte/icons/circle-check";
    import CircleQuestionMark from "@lucide/svelte/icons/circle-question-mark";
    import NavigationMenu from "../../../components/molecules/NavigationMenu.svelte";
    import NavigationMenuContent from "../../../components/molecules/NavigationMenuContent.svelte";
    import NavigationMenuItem from "../../../components/molecules/NavigationMenuItem.svelte";
    import NavigationMenuLink from "../../../components/molecules/NavigationMenuLink.svelte";
    import NavigationMenuList from "../../../components/molecules/NavigationMenuList.svelte";
    import NavigationMenuTrigger from "../../../components/molecules/NavigationMenuTrigger.svelte";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();
</script>

{#if exampleIndex === 0}
    <NavigationMenu
        items={[
            {
                value: "home",
                label: "Home",
                content: [
                    {
                        href: "/docs",
                        label: "Introduction",
                        description:
                            "Re-usable components built using Svelte and Tailwind CSS.",
                    },
                    {
                        href: "/docs#install",
                        label: "Installation",
                        description:
                            "How to install dependencies and structure your app.",
                    },
                ],
            },
            {
                value: "components",
                label: "Components",
                content: [
                    {
                        href: "/components/button",
                        label: "Button",
                        description:
                            "A clickable button component with multiple variants.",
                    },
                    {
                        href: "/components/input",
                        label: "Input",
                        description:
                            "A form input component with validation support.",
                    },
                ],
            },
            {
                value: "docs",
                label: "Docs",
                href: "/docs",
            },
        ]}
    />
{:else if exampleIndex === 1}
    <NavigationMenu>
        <NavigationMenuList>
            <NavigationMenuItem value="home">
                <NavigationMenuTrigger value="home"
                    >Home</NavigationMenuTrigger
                >
                <NavigationMenuContent value="home">
                    <ul
                        class="grid gap-2 md:w-[400px] lg:w-[500px] lg:grid-cols-[.75fr_1fr]"
                    >
                        <li class="row-span-3">
                            <NavigationMenuLink asChild>
                                <a
                                    class="flex h-full w-full flex-col justify-end rounded-md bg-linear-to-b from-muted/50 to-muted p-4 no-underline outline-none focus:shadow-md md:p-6"
                                    href="/"
                                >
                                    <div
                                        class="mb-2 text-lg font-medium"
                                    >
                                        zabi-components
                                    </div>
                                    <p
                                        class="text-sm leading-tight text-description"
                                    >
                                        Beautifully designed
                                        components built
                                        with Tailwind CSS.
                                    </p>
                                </a>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink href="/docs">
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Introduction
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    Re-usable components built
                                    using Svelte and Tailwind
                                    CSS.
                                </p>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/docs#install"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Installation
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    How to install dependencies
                                    and structure your app.
                                </p>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/theming"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Typography
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    Styles for headings,
                                    paragraphs, lists...etc
                                </p>
                            </NavigationMenuLink>
                        </li>
                    </ul>
                </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="components">
                <NavigationMenuTrigger value="components"
                    >Components</NavigationMenuTrigger
                >
                <NavigationMenuContent value="components">
                    <ul
                        class="grid gap-2 sm:w-[400px] md:w-[500px] md:grid-cols-2 lg:w-[600px]"
                    >
                        <li>
                            <NavigationMenuLink
                                href="/components/button"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Button
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    A clickable button component
                                    with multiple variants.
                                </p>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/components/input"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Input
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    A form input component with
                                    validation support.
                                </p>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/components/card"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Card
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    A flexible card container
                                    with semantic variants.
                                </p>
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/components/modal"
                            >
                                <div
                                    class="text-sm font-medium leading-none"
                                >
                                    Modal
                                </div>
                                <p
                                    class="line-clamp-2 text-sm leading-snug text-description"
                                >
                                    A modal dialog with backdrop
                                    and customizable content.
                                </p>
                            </NavigationMenuLink>
                        </li>
                    </ul>
                </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem value="docs">
                <NavigationMenuLink href="/docs"
                    >Docs</NavigationMenuLink
                >
            </NavigationMenuItem>
        </NavigationMenuList>
    </NavigationMenu>
{:else if exampleIndex === 2}
    <NavigationMenu>
        <NavigationMenuList>
            <NavigationMenuItem value="status">
                <NavigationMenuTrigger value="status"
                    >Status</NavigationMenuTrigger
                >
                <NavigationMenuContent value="status">
                    <ul class="grid w-[200px] gap-4">
                        <li>
                            <NavigationMenuLink
                                href="/components"
                                class="flex flex-row items-center gap-2"
                            >
                                <CircleQuestionMark
                                    class="h-4 w-4"
                                />
                                Backlog
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/components"
                                class="flex flex-row items-center gap-2"
                            >
                                <Circle class="h-4 w-4" />
                                To Do
                            </NavigationMenuLink>
                        </li>
                        <li>
                            <NavigationMenuLink
                                href="/components"
                                class="flex flex-row items-center gap-2"
                            >
                                <CircleCheck
                                    class="h-4 w-4"
                                />
                                Done
                            </NavigationMenuLink>
                        </li>
                    </ul>
                </NavigationMenuContent>
            </NavigationMenuItem>
        </NavigationMenuList>
    </NavigationMenu>
{/if}
