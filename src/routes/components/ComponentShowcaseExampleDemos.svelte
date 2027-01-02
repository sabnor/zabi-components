<script lang="ts">
    import ComponentDemo from "../../components/molecules/ComponentDemo.svelte";
    import { getComponentDemo } from "./demos/registry";
    import Button from "../../components/atoms/Button.svelte";
    import IconButton from "../../components/atoms/IconButton.svelte";
    import Card from "../../components/atoms/Card.svelte";
    import CardHeader from "../../components/atoms/CardHeader.svelte";
    import CardContent from "../../components/atoms/CardContent.svelte";
    import Input from "../../components/atoms/Input.svelte";
    import Textarea from "../../components/atoms/Textarea.svelte";
    import Alert from "../../components/molecules/Alert.svelte";
    import Badge from "../../components/atoms/Badge.svelte";
    import Checkbox from "../../components/atoms/Checkbox.svelte";
    import Select from "../../components/atoms/Select.svelte";
    import Toggle from "../../components/atoms/Toggle.svelte";
    import Progress from "../../components/atoms/Progress.svelte";
    import Heading from "../../components/atoms/Heading.svelte";
    import Modal from "../../components/molecules/Modal.svelte";
    import Dropdown from "../../components/molecules/Dropdown.svelte";
    import Tabs from "../../components/molecules/Tabs.svelte";
    import ColorPicker from "../../components/atoms/ColorPicker.svelte";
    import CodeBlock from "../../components/atoms/CodeBlock.svelte";
    import CopyButton from "../../components/atoms/CopyButton.svelte";
    import FeatureCard from "../../components/atoms/FeatureCard.svelte";
    import OptimizedImage from "../../components/atoms/OptimizedImage.svelte";
    import Skeleton from "../../components/atoms/Skeleton.svelte";
    import SkeletonGroup from "../../components/atoms/SkeletonGroup.svelte";
    import Toast from "../../components/atoms/Toast.svelte";
    import Toaster from "../../components/molecules/Toaster.svelte";
    import { pushToast } from "../../components/molecules/toast-store.js";
    import Tooltip from "../../components/atoms/Tooltip.svelte";
    import ContactForm from "../../components/molecules/ContactForm.svelte";
    import Form from "../../components/molecules/Form.svelte";
    import ImageUpload from "../../components/molecules/ImageUpload.svelte";
    import SlideUp from "../../components/molecules/SlideUp.svelte";
    import NavigationMenu from "../../components/molecules/NavigationMenu.svelte";
    import NavigationMenuList from "../../components/molecules/NavigationMenuList.svelte";
    import NavigationMenuItem from "../../components/molecules/NavigationMenuItem.svelte";
    import NavigationMenuTrigger from "../../components/molecules/NavigationMenuTrigger.svelte";
    import NavigationMenuContent from "../../components/molecules/NavigationMenuContent.svelte";
    import NavigationMenuLink from "../../components/molecules/NavigationMenuLink.svelte";
    import TopNavbar from "../../components/organisms/TopNavbar.svelte";
    import SidebarNavigation from "../../components/organisms/SidebarNavigation.svelte";
    import SidebarAccountPanel from "../../components/organisms/SidebarAccountPanel.svelte";
    import SidebarPanel from "../../components/organisms/SidebarPanel.svelte";
    import Table from "../../components/atoms/Table.svelte";
    import CardFooter from "../../components/atoms/CardFooter.svelte";
    import ThemeToggle from "../../components/atoms/ThemeToggle.svelte";
    import Divider from "../../components/atoms/Divider.svelte";
    import Container from "../../components/atoms/Container.svelte";
    import Text from "../../components/atoms/Text.svelte";
    import ActionPanel from "../../components/atoms/ActionPanel.svelte";
    import RadioGroup from "../../components/molecules/RadioGroup.svelte";
    import FormField from "../../components/molecules/FormField.svelte";
    import Header from "../../components/molecules/Header.svelte";
    import EmptyState from "../../components/molecules/EmptyState.svelte";
    import Page from "../../components/molecules/Page.svelte";
    import Section from "../../components/molecules/Section.svelte";
    import SidebarBrandHeader from "../../components/molecules/SidebarBrandHeader.svelte";
    import SidebarFooter from "../../components/molecules/SidebarFooter.svelte";
    import SidebarNavSection from "../../components/molecules/SidebarNavSection.svelte";
    import { fixedSidebarFlyout } from "../../components/util/fixed-sidebar-flyout.js";
    import CircleCheck from "@lucide/svelte/icons/circle-check";
    import CircleQuestionMark from "@lucide/svelte/icons/circle-question-mark";
    import Circle from "@lucide/svelte/icons/circle";
    import Heart from "@lucide/svelte/icons/heart";
    import Bold from "@lucide/svelte/icons/bold";
    import Italic from "@lucide/svelte/icons/italic";
    import Trash2 from "@lucide/svelte/icons/trash-2";
    import Pencil from "@lucide/svelte/icons/pencil";
    import Copy from "@lucide/svelte/icons/copy";
    import Archive from "@lucide/svelte/icons/archive";
    import type { DropdownOption } from "../../components/util/dropdown.js";
    import Zap from "@lucide/svelte/icons/zap";
    import ShieldCheck from "@lucide/svelte/icons/shield-check";
    import Sparkles from "@lucide/svelte/icons/sparkles";
    import type { ComponentMetadata } from "../../types/page.types";
    import {
        selectOptions,
        sampleCode,
        sidebarAppShellDemoItems,
        sidebarNavItems,
        sidebarProjectItems,
    } from "$lib/showcase/components-showcase-constants";

    interface Props {
        component: ComponentMetadata;
        modalOpen?: boolean;
        slideUpOpen?: boolean;
        activeTab?: string;
        selectValue?: string | number | undefined;
        sidebarPath?: string;
        sidebarSearchValue?: string;
        sidebarSearchPanelOpen?: boolean;
        sidebarProjectSearch?: string;
        selectedProjectId?: string;
    }

    let {
        component,
        modalOpen = $bindable(false),
        slideUpOpen = $bindable(false),
        activeTab = $bindable("tab1"),
        selectValue = $bindable<string | number | undefined>(undefined),
        sidebarPath = $bindable("/revenue"),
        sidebarSearchValue = $bindable(""),
        sidebarSearchPanelOpen = $bindable(false),
        sidebarProjectSearch = $bindable(""),
        selectedProjectId = $bindable("proj-zabi-web"),
    }: Props = $props();

    /** Local state for the SidebarNavigation “app shell” demo only. */
    let appShellPath = $state("/workspace/overview");
    let appShellSearchValue = $state("");

    /** SidebarNavigation profile-panel demo (matches project picker behavior). */
    const sidebarAccountPanelId = "sidebar-account-panel";
    let sidebarAccountPanelOpen = $state(false);
    let sidebarAccountLightMode = $state(false);
    /** SidebarNavigation app-shell profile-panel demo. */
    const appShellAccountPanelId = "app-shell-account-panel";
    let appShellAccountPanelOpen = $state(false);
    let appShellAccountLightMode = $state(false);

    /** IconButton toolbar-toggle demo. */
    let iconButtonBold = $state(true);
    let iconButtonItalic = $state(false);

    let alertDemoFailed = $state(false);
    let copyFailed = $state(false);
    let dropdownDemoAOpen = $state(false);
    let dropdownDemoBOpen = $state(false);
    let dropdownDemoCOpen = $state(false);
    let dropdownDemoDOpen = $state(false);
    let dropdownDemoDCloses = $state(0);
    const dropdownDemoOptions: DropdownOption[] = [
        { value: "edit", label: "Edit", icon: Pencil },
        {
            value: "duplicate",
            label: "Duplicate",
            icon: Copy,
            description: "Copies the settings too.",
        },
        {
            value: "archive",
            label: "Archive",
            icon: Archive,
            disabled: true,
            description: "Only an owner can archive a project.",
        },
        { value: "delete", label: "Delete", icon: Trash2, tone: "danger" },
    ];

    let formFieldDemoEmail = $state("");
    let radioGroupDemoValue = $state("basic");

    const radioGroupDemoOptions = [
        {
            value: "basic",
            label: "Basic",
            description: "Core features for small teams",
        },
        {
            value: "pro",
            label: "Pro",
            description: "Advanced controls and support",
        },
    ];

    function toggleSidebarAccountPanel(): void {
        sidebarAccountPanelOpen = !sidebarAccountPanelOpen;
    }

    function toggleAppShellAccountPanel(): void {
        appShellAccountPanelOpen = !appShellAccountPanelOpen;
    }

    function appShellLeafTitle(path: string): string {
        const segments = path.split("/").filter(Boolean);
        const leaf = segments[segments.length - 1] ?? "overview";
        return leaf
            .split("-")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
    }

    const appShellMainTitle = $derived(appShellLeafTitle(appShellPath));

    /** The Toaster example with the app's own words switches the page's one Toaster to these. */
    let toasterCustom = $state(false);
    const toasterWords = {
        regionLabel: "Notices",
        successTitle: "All done",
        errorTitle: "That did not work",
        warningTitle: "Heads up",
        infoTitle: "For your information",
        closesIn: (seconds: number) => `Goes away in ${seconds} seconds.`,
        pausedClosesIn: (seconds: number) => `Paused. Goes away in ${seconds} seconds.`,
        stop: "Pause",
        okay: "Got it",
        expand: "Show more",
        collapse: "Show less",
        dismiss: "Dismiss this message",
        actionAvailable: (label: string) => `${label} is available.`,
    };
</script>

<div class="space-y-8">
    {#each component.examples as example, exampleIndex (example.title)}
        <ComponentDemo
            title={example.title}
            description={example.description}
            code={example.code}
            language={example.language || "svelte"}
        >
            {@const Demo = getComponentDemo(component.name)}
            {#if Demo}
                <Demo
                    {exampleIndex}
                    {modalOpen}
                    {slideUpOpen}
                    {activeTab}
                    {selectValue}
                    {sidebarPath}
                    {sidebarSearchValue}
                    {sidebarSearchPanelOpen}
                    {sidebarProjectSearch}
                    {selectedProjectId}
                />
            {:else if component.name === "Button"}
                <div class="space-y-4">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="text-sm font-medium text-headline">
                            Variants:
                        </span>
                        {#each component.variants as variant}
                            <span
                                class="rounded-md bg-surface-raised px-2 py-1 text-xs text-headline"
                            >
                                {variant}
                            </span>
                        {/each}
                    </div>
                    <div
                        class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5"
                    >
                        <Button variant="primary" text="Primary" />
                        <Button variant="secondary" text="Secondary" />
                        <Button variant="outline" text="Outline" />
                        <Button variant="ghost" text="Ghost" />
                        <Button variant="link" text="Link" />
                        <Button variant="danger" text="Danger" />
                        <Button variant="accent" text="Accent" />
                    </div>
                    <div class="flex flex-wrap gap-4 items-center">
                        <Button
                            variant="primary"
                            disabled
                            text="Disabled Primary"
                        />
                        <Button
                            variant="secondary"
                            disabled
                            text="Disabled Secondary"
                        />
                        <Button
                            variant="danger"
                            disabled
                            text="Disabled Danger"
                        />
                    </div>
                </div>
            {:else if component.name === "IconButton"}
                <div class="space-y-4">
                    <div class="flex flex-wrap gap-4 items-center">
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                primary
                            </span>
                            <IconButton variant="primary" label="Favorite">
                                <Heart />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                secondary
                            </span>
                            <IconButton variant="secondary" label="Favorite">
                                <Heart />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                ghost
                            </span>
                            <IconButton variant="ghost" label="Favorite">
                                <Heart />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                outline
                            </span>
                            <IconButton variant="outline" label="Favorite">
                                <Heart />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                danger
                            </span>
                            <IconButton variant="danger" label="Remove">
                                <Heart />
                            </IconButton>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-4 items-center">
                        <IconButton variant="primary" disabled label="Favorite">
                            <Heart />
                        </IconButton>
                        <IconButton
                            variant="secondary"
                            disabled
                            label="Favorite"
                        >
                            <Heart />
                        </IconButton>
                        <IconButton variant="danger" disabled label="Remove">
                            <Heart />
                        </IconButton>
                        <IconButton
                            variant="outline"
                            unavailable
                            label="Favorite, not right now"
                        >
                            <Heart />
                        </IconButton>
                    </div>
                    <div class="flex flex-wrap gap-4 items-end">
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                xs
                            </span>
                            <IconButton
                                variant="outline"
                                size="xs"
                                label="Favorite"
                            >
                                <Heart size={14} />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                sm
                            </span>
                            <IconButton
                                variant="outline"
                                size="sm"
                                label="Favorite"
                            >
                                <Heart size={16} />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                md
                            </span>
                            <IconButton variant="outline" label="Favorite">
                                <Heart size={20} />
                            </IconButton>
                        </div>
                        <div class="flex flex-col items-center gap-1">
                            <span class="text-xs font-medium text-headline">
                                lg
                            </span>
                            <IconButton
                                variant="outline"
                                size="lg"
                                label="Favorite"
                            >
                                <Heart />
                            </IconButton>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-4 items-center">
                        <div
                            class="flex items-center gap-1"
                            role="toolbar"
                            aria-label="Text formatting"
                        >
                            <IconButton
                                variant="ghost"
                                size="sm"
                                label="Bold"
                                bind:pressed={iconButtonBold}
                            >
                                <Bold size={16} />
                            </IconButton>
                            <IconButton
                                variant="ghost"
                                size="sm"
                                label="Italic"
                                bind:pressed={iconButtonItalic}
                            >
                                <Italic size={16} />
                            </IconButton>
                        </div>
                        <IconButton variant="ghost" tone="danger" label="Delete">
                            <Trash2 size={20} />
                        </IconButton>
                        <IconButton
                            variant="outline"
                            tone="danger"
                            label="Delete"
                        >
                            <Trash2 size={20} />
                        </IconButton>
                        <IconButton
                            variant="ghost"
                            tone="danger"
                            size="xs"
                            label="Delete"
                        >
                            <Trash2 size={14} />
                        </IconButton>
                    </div>
                </div>
            {:else if component.name === "Input"}
                <div class="w-full space-y-4">
                    <Input
                        label="Name"
                        placeholder="Enter your name"
                        variant="default"
                    />
                    <Input
                        label="Email"
                        type="email"
                        placeholder="Enter your email"
                        variant="success"
                    />
                    <Input
                        label="Password"
                        type="password"
                        placeholder="Enter your password"
                        variant="warning"
                    />
                    <Input
                        label="Error Field"
                        placeholder="This field has an error"
                        variant="error"
                    />
                    <Input
                        label="Disabled Field"
                        placeholder="This field is disabled"
                        disabled={true}
                    />
                </div>
            {:else if component.name === "Card"}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader title="Default" />
                        <CardContent>
                            <p class="text-description">
                                A hairline edge and no shadow. The standard
                                container for grouped content.
                            </p>
                        </CardContent>
                    </Card>
                    <Card variant="elevated">
                        <CardHeader title="Elevated" />
                        <CardContent>
                            <p class="text-description">
                                A raised surface with a shadow, for content
                                that floats above the page.
                            </p>
                        </CardContent>
                    </Card>
                    <Card variant="flat">
                        <CardHeader title="Flat" />
                        <CardContent>
                            <p class="text-description">
                                No edge and no shadow, for a quiet group
                                inside another surface.
                            </p>
                        </CardContent>
                    </Card>
                    <Card href="#card-link">
                        <CardHeader title="Link" />
                        <CardContent>
                            <p class="text-description">
                                With href the whole card is one link, with
                                hover, pressed and focus states.
                            </p>
                        </CardContent>
                    </Card>
                    <Card tone="tint">
                        <CardHeader title="Tint" />
                        <CardContent>
                            <p>A soft brand tint. The fill is the edge.</p>
                        </CardContent>
                    </Card>
                    <Card tone="brand">
                        <CardHeader title="Brand" />
                        <CardContent>
                            <p>
                                The brand fill. Text and controls inside
                                take its label colour.
                            </p>
                        </CardContent>
                    </Card>
                    <Card tone="accent">
                        <CardHeader title="Accent" />
                        <CardContent>
                            <p>
                                The accent fill, for the one block that
                                should stand out.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            {:else if component.name === "Alert" && exampleIndex === 1}
                <div class="w-full space-y-4">
                    <Button text="Save" onclick={() => (alertDemoFailed = true)} />
                    <Alert
                        variant="error"
                        live="always"
                        bind:open={alertDemoFailed}
                        title="Not saved"
                        message="Check your connection and try again."
                        closable
                    />
                </div>
            {:else if component.name === "Alert"}
                <div class="space-y-4">
                    <Alert
                        variant="info"
                        title="Info Alert"
                        message="This is an informational message."
                    />
                    <Alert
                        variant="success"
                        title="Success!"
                        message="Your action was completed successfully."
                    />
                    <Alert
                        variant="warning"
                        title="Warning"
                        message="Please review your input before proceeding."
                    />
                    <Alert
                        variant="error"
                        title="Error"
                        message="Something went wrong. Please try again."
                    />
                    <Alert
                        variant="info"
                        title="Closable"
                        message="The close button in the corner dismisses this alert."
                        closable
                    />
                </div>
            {:else if component.name === "ContactForm"}
                <div class="w-full">
                    <ContactForm />
                </div>
            {:else if component.name === "Dropdown"}
                {#if exampleIndex === 0}
                <div class="flex w-full flex-wrap gap-4">
                    <Dropdown bind:open={dropdownDemoAOpen}>
                        {#snippet trigger(aria)}
                            <Button
                                text="Select an option"
                                onclick={() => (dropdownDemoAOpen = !dropdownDemoAOpen)}
                                {...aria}
                            />
                        {/snippet}
                        {#snippet children()}
                            <div class="space-y-1 p-2">
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Option 1</button
                                >
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Option 2</button
                                >
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Option 3</button
                                >
                            </div>
                        {/snippet}
                    </Dropdown>
                    <Dropdown bind:open={dropdownDemoBOpen}>
                        {#snippet trigger(aria)}
                            <Button
                                text="Choose a color"
                                onclick={() => (dropdownDemoBOpen = !dropdownDemoBOpen)}
                                {...aria}
                            />
                        {/snippet}
                        {#snippet children()}
                            <div class="space-y-1 p-2">
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Red</button
                                >
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Blue</button
                                >
                                <button
                                    type="button"
                                    role="menuitem"
                                    class="focus-ring w-full rounded-control px-3 py-2 pointer-coarse:py-3 text-left hover:bg-surface-overlay-hover active:bg-surface-active"
                                    >Green</button
                                >
                            </div>
                        {/snippet}
                    </Dropdown>
                </div>
                {:else if exampleIndex === 1}
                    <Dropdown
                        bind:open={dropdownDemoCOpen}
                        aria-label="Project actions"
                        options={dropdownDemoOptions}
                        onoptionclick={() => (dropdownDemoCOpen = false)}
                    >
                        {#snippet trigger(aria)}
                            <Button
                                text="Project actions"
                                variant="secondary"
                                onclick={() =>
                                    (dropdownDemoCOpen = !dropdownDemoCOpen)}
                                {...aria}
                            />
                        {/snippet}
                    </Dropdown>
                {:else}
                <div class="flex w-full flex-col items-start gap-3">
                    <Dropdown
                        open={dropdownDemoDOpen}
                        aria-label="Row actions"
                        options={dropdownDemoOptions}
                        onoptionclick={() => (dropdownDemoDOpen = false)}
                        onclose={() => {
                            dropdownDemoDOpen = false;
                            dropdownDemoDCloses += 1;
                        }}
                    >
                        {#snippet trigger(aria)}
                            <Button
                                text="Actions"
                                variant="secondary"
                                onclick={() =>
                                    (dropdownDemoDOpen = !dropdownDemoDOpen)}
                                {...aria}
                            />
                        {/snippet}
                    </Dropdown>
                    <p class="text-sm text-description">
                        Closed itself: {dropdownDemoDCloses}
                    </p>
                </div>
                {/if}
            {:else if component.name === "ImageUpload"}
                <div class="w-full">
                    <ImageUpload
                        label="Cover image"
                        accept="image/jpeg,image/png,image/gif"
                        placeholder="Choose an image"
                    />
                </div>
            {:else if component.name === "Modal"}
                <div class="space-y-4">
                    <Button
                        onclick={() => (modalOpen = true)}
                        text="Open Modal"
                    />
                    <Modal bind:open={modalOpen} title="Example Modal">
                        <p class="text-description mb-4">
                            This is a modal dialog with some content.
                        </p>
                        <div class="flex gap-2 justify-end">
                            <Button
                                variant="secondary"
                                onclick={() => (modalOpen = false)}
                                text="Cancel"
                            />
                            <Button
                                onclick={() => (modalOpen = false)}
                                text="Confirm"
                            />
                        </div>
                    </Modal>
                </div>
            {:else if component.name === "SlideUp"}
                <div class="space-y-4">
                    <Button
                        onclick={() => (slideUpOpen = true)}
                        text="Open Slide Up"
                    />
                    <SlideUp bind:open={slideUpOpen} title="Slide Up Panel">
                        <div class="p-6">
                            <h3
                                class="text-lg font-semibold text-headline mb-4"
                            >
                                Slide Up Panel
                            </h3>
                            <p class="text-description mb-4">
                                This is a slide-up panel with custom content.
                            </p>
                            <Button
                                onclick={() => (slideUpOpen = false)}
                                text="Close"
                            />
                        </div>
                    </SlideUp>
                </div>
            {:else if component.name === "Tabs"}
                <div class="w-full">
                    <Tabs
                        tabs={[
                            {
                                id: "tab1",
                                label: "Overview",
                            },
                            {
                                id: "tab2",
                                label: "Details",
                            },
                            {
                                id: "tab3",
                                label: "Settings",
                            },
                        ]}
                        activeTab="tab1"
                    >
                        {#if activeTab === "tab1"}
                            <p>This is the overview tab content.</p>
                        {:else if activeTab === "tab2"}
                            <p>This is the details tab content.</p>
                        {:else if activeTab === "tab3"}
                            <p>This is the settings tab content.</p>
                        {/if}
                    </Tabs>
                </div>
            {:else if component.name === "NavigationMenu"}
                <div class="space-y-6">
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-4">
                            Data-Driven API
                        </h4>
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
                                            href: "/docs/installation",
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
                    </div>
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-4">
                            Compound Component API
                        </h4>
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
                                            <NavigationMenuLink
                                                href="/docs/installation"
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
                                            <NavigationMenuLink
                                                href="/docs/primitives/typography"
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
                    </div>
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-4">
                            With Icons
                        </h4>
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
                                                    href="#"
                                                    class="flex flex-row items-center gap-2"
                                                >
                                                    <CircleQuestionMark
                                                        class="h-4 w-4"
                                                    />
                                                    Backlog
                                                </NavigationMenuLink>
                                                <NavigationMenuLink
                                                    href="#"
                                                    class="flex flex-row items-center gap-2"
                                                >
                                                    <Circle class="h-4 w-4" />
                                                    To Do
                                                </NavigationMenuLink>
                                                <NavigationMenuLink
                                                    href="#"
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
                    </div>
                </div>
            {:else if component.name === "TopNavbar"}
                <div class="space-y-6">
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-2">
                            Full bar with inline links
                        </h4>
                        <TopNavbar
                            brand="Zabi Components"
                            brandHref="/"
                            showThemeToggle={false}
                            items={[
                                {
                                    label: "Home",
                                    href: "/",
                                },
                                {
                                    label: "Components",
                                    href: "/components",
                                },
                                {
                                    label: "Docs",
                                    href: "/docs",
                                },
                            ]}
                            navVariant="header"
                            currentPath="/components"
                        />
                    </div>
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-2">
                            Embedded link list
                        </h4>
                        <div
                            class="rounded-lg border border-border bg-surface-inset p-4"
                        >
                            <TopNavbar
                                embedded
                                aria-label="Demo navigation"
                                navVariant="header"
                                items={[
                                    {
                                        label: "Home",
                                        href: "/",
                                    },
                                    {
                                        label: "About",
                                        href: "/about",
                                    },
                                    {
                                        label: "Contact",
                                        href: "/contact",
                                    },
                                ]}
                                currentPath="/about"
                            />
                        </div>
                    </div>
                </div>
            {:else if component.name === "SidebarNavigation"}
                <div class="space-y-10">
                    <section
                        class="rounded-xl border border-border bg-surface-inset p-5 ring-1 ring-border/40"
                        aria-labelledby="sn-built-from"
                    >
                        <h4
                            id="sn-built-from"
                            class="mb-2 text-sm font-semibold text-headline"
                        >
                            What
                            <code
                                class="rounded bg-neutral-subtle px-1 font-mono text-xs"
                                >SidebarNavigation</code
                            >
                            is built from
                        </h4>
                        <p
                            class="mb-3 text-sm leading-relaxed text-description"
                        >
                            The organism composes smaller pieces from this
                            library plus icons. Section headings and grouped
                            lists come from
                            <strong class="text-headline"
                                >SidebarNavSection</strong
                            >; optional logo + wordmark from
                            <strong class="text-headline"
                                >SidebarBrandHeader</strong
                            >. Row badges use
                            <a
                                href="/components/Badge"
                                class="text-link font-medium underline-offset-2 hover:underline"
                                >Badge</a
                            >, search uses
                            <a
                                href="/components/Input"
                                class="text-link font-medium underline-offset-2 hover:underline"
                                >Input</a
                            >
                            (or a search trigger button). For “pick a workspace”
                            flows, pair the rail with
                            <a
                                href="/components/SidebarPanel"
                                class="text-link font-medium underline-offset-2 hover:underline"
                                >SidebarPanel</a
                            >
                            (see the second example below).
                        </p>
                        <ul
                            class="list-disc space-y-1.5 pl-5 text-sm text-description"
                        >
                            <li>
                                <span class="font-medium text-headline"
                                    >Molecules</span
                                >
                                —
                                <code class="text-xs font-mono"
                                    >SidebarBrandHeader</code
                                >,
                                <code class="text-xs font-mono"
                                    >SidebarNavSection</code
                                >
                            </li>
                            <li>
                                <span class="font-medium text-headline"
                                    >Atoms</span
                                >
                                —
                                <code class="text-xs font-mono">Badge</code>,
                                <code class="text-xs font-mono">Input</code>
                            </li>
                            <li>
                                <span class="font-medium text-headline"
                                    >Icons</span
                                >
                                —
                                <code class="text-xs font-mono"
                                    >@lucide/svelte</code
                                > (e.g. Search, LogOut, Sun, Moon)
                            </li>
                        </ul>
                    </section>

                    <div>
                        <h4 class="mb-1 text-sm font-medium text-headline">
                            Realistic app shell
                        </h4>
                        <p
                            class="mb-4 text-sm leading-relaxed text-description"
                        >
                            A compact product layout: floating sidebar rail (<code
                                class="font-mono text-xs">layout="card"</code
                            >), brand row, grouped primary nav, footer profile +
                            logout + theme, and a main column where your routed
                            page content would render.
                        </p>
                        <div
                            class="flex flex-col overflow-visible rounded-2xl border border-border bg-surface-base shadow-sm md:min-h-[min(520px,65vh)] md:flex-row md:items-stretch"
                        >
                            {#snippet appShellProfilePanel()}
                                <SidebarAccountPanel
                                    panelId={appShellAccountPanelId}
                                    profileName="Alex Rivera"
                                    profileEmail="alex@northwind.app"
                                    bind:isLightMode={appShellAccountLightMode}
                                    onthemetoggle={(next) =>
                                        (appShellAccountLightMode = next)}
                                    onlogout={() =>
                                        (appShellAccountPanelOpen = false)}
                                    onaccount={() =>
                                        (appShellAccountPanelOpen = false)}
                                    onclose={() =>
                                        (appShellAccountPanelOpen = false)}
                                    variant="elevated"
                                />
                            {/snippet}
                            <SidebarNavigation
                                layout="card"
                                class="min-h-[min(480px,60vh)] shrink-0 md:min-h-0 md:max-w-[280px]"
                                brandName="Northwind"
                                logoSrc="/favicon.png"
                                logoAlt="Northwind"
                                items={sidebarAppShellDemoItems}
                                currentPath={appShellPath}
                                bind:searchValue={appShellSearchValue}
                                searchMode="input"
                                searchPlaceholder="Search workspace…"
                                profileName="Alex Rivera"
                                profileEmail="alex@northwind.app"
                                profileInitials="AR"
                                onprofileclick={toggleAppShellAccountPanel}
                                profilePanelOpen={appShellAccountPanelOpen}
                                profilePanelControlsId={appShellAccountPanelId}
                                profilePanel={appShellProfilePanel}
                                onnavigate={(item, event) => {
                                    event.preventDefault();
                                    appShellPath = item.href;
                                }}
                            />
                            <div
                                class="flex min-h-0 min-w-0 flex-1 flex-col gap-4 border-t border-border p-5 md:border-l md:border-t-0"
                            >
                                <header
                                    class="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3"
                                >
                                    <div>
                                        <p
                                            class="text-xs font-medium uppercase tracking-wide text-description"
                                        >
                                            Main content (your app route)
                                        </p>
                                        <h3
                                            class="text-xl font-semibold text-headline"
                                        >
                                            {appShellMainTitle}
                                        </h3>
                                    </div>
                                    <Badge variant="info" text="Demo preview" />
                                </header>
                                <div class="grid flex-1 gap-3 sm:grid-cols-2">
                                    <Card>
                                        <CardHeader title="Pipeline" />
                                        <CardContent>
                                            <p class="text-sm text-description">
                                                Cards, tables, or charts would
                                                live here—whatever the selected
                                                nav item loads in a real
                                                SvelteKit
                                                <code class="font-mono text-xs"
                                                    >+page.svelte</code
                                                >.
                                            </p>
                                        </CardContent>
                                    </Card>
                                    <Card>
                                        <CardHeader title="Activity" />
                                        <CardContent>
                                            <ul
                                                class="space-y-2 text-sm text-description"
                                            >
                                                <li>Design review · 2:00 PM</li>
                                                <li>
                                                    Deploy preview #412 · passed
                                                </li>
                                                <li>New comment on PR #88</li>
                                            </ul>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h4 class="text-sm font-medium text-headline mb-2">
                            Searchable Input Mode
                        </h4>
                        <div
                            class="inline-block overflow-visible rounded-2xl border border-border"
                        >
                            <SidebarNavigation
                                profileName="Zabi"
                                profileEmail="hello@zabi.dev"
                                profileInitials="ZA"
                                mode="expanded"
                                searchMode="input"
                                items={sidebarNavItems}
                                currentPath={sidebarPath}
                                bind:searchValue={sidebarSearchValue}
                                onnavigate={(item, event) => {
                                    event.preventDefault();
                                    sidebarPath = item.href;
                                }}
                            />
                        </div>
                    </div>
                    <div>
                        <h4 class="text-sm font-medium text-headline mb-2">
                            Trigger Button + sidebar panel
                        </h4>
                        <div
                            data-sidebar-flyout-root
                            class="inline-flex max-w-full flex-col gap-4 align-top md:flex-row md:flex-nowrap"
                        >
                            {#snippet sidebarProfilePanel()}
                                <SidebarAccountPanel
                                    panelId={sidebarAccountPanelId}
                                    profileName="Jane Doe"
                                    profileEmail="jane@example.com"
                                    bind:isLightMode={sidebarAccountLightMode}
                                    onthemetoggle={(next) =>
                                        (sidebarAccountLightMode = next)}
                                    onlogout={() =>
                                        (sidebarAccountPanelOpen = false)}
                                    onaccount={() =>
                                        (sidebarAccountPanelOpen = false)}
                                    onclose={() =>
                                        (sidebarAccountPanelOpen = false)}
                                    variant="plain"
                                />
                            {/snippet}
                            <SidebarNavigation
                                profileName="Zabi"
                                profileEmail="hello@zabi.dev"
                                profileInitials="ZA"
                                mode="expanded"
                                searchMode="button"
                                items={sidebarNavItems}
                                currentPath={sidebarPath}
                                searchValue={selectedProjectId
                                    ? sidebarProjectItems.find(
                                          (item) =>
                                              item.id === selectedProjectId,
                                      )?.label || "Search projects"
                                    : "Search projects"}
                                onsearchclick={() => {
                                    sidebarSearchPanelOpen =
                                        !sidebarSearchPanelOpen;
                                }}
                                onnavigate={(item, event) => {
                                    event.preventDefault();
                                    sidebarPath = item.href;
                                }}
                                onprofileclick={toggleSidebarAccountPanel}
                                profilePanelOpen={sidebarAccountPanelOpen}
                                profilePanelControlsId={sidebarAccountPanelId}
                                profilePanel={sidebarProfilePanel}
                            />
                            {#if sidebarSearchPanelOpen}
                                <div
                                    class="max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto overscroll-contain outline-none"
                                    role="presentation"
                                    use:fixedSidebarFlyout={{
                                        open: sidebarSearchPanelOpen,
                                        align: "top",
                                        gap: 12,
                                        anchorRole: "search",
                                    }}
                                >
                                    <SidebarPanel
                                        title="Project picker"
                                        subtitle="Search and switch projects"
                                        searchPlaceholder="Search projects..."
                                        aria-label="Project picker panel"
                                        widthClass="w-full min-w-0 max-w-xs md:w-80"
                                        items={sidebarProjectItems}
                                        bind:searchValue={sidebarProjectSearch}
                                        bind:selectedItemId={selectedProjectId}
                                        onclose={() => {
                                            sidebarSearchPanelOpen = false;
                                        }}
                                    />
                                </div>
                            {/if}
                        </div>
                    </div>
                </div>
            {:else if component.name === "SidebarPanel"}
                <div class="w-full space-y-6">
                    <SidebarPanel
                        widthClass="w-full sm:w-80"
                        title="Project picker"
                        subtitle="Search and switch projects"
                        searchPlaceholder="Search projects..."
                        aria-label="Project picker panel"
                        items={sidebarProjectItems}
                        bind:searchValue={sidebarProjectSearch}
                        bind:selectedItemId={selectedProjectId}
                    />
                    <SidebarPanel
                        widthClass="w-full sm:w-80"
                        title="Empty list"
                        subtitle="First-time setup state"
                        searchPlaceholder="Search…"
                        aria-label="Empty panel example"
                        items={[]}
                        emptyStateTitle="No items yet"
                        emptyStateDescription="Create your first item to get started."
                    />
                </div>
            {:else if component.name === "ColorPicker"}
                <div class="w-full space-y-6">
                    <ColorPicker label="Choose a color" />
                    <ColorPicker value="#3b82f6" label="Background Color" />
                    <ColorPicker disabled={true} label="Disabled Picker" />
                </div>
            {:else if component.name === "Badge"}
                <div class="flex flex-wrap gap-2 items-center">
                    <Badge text="Default" />
                    <Badge variant="success" text="Success" />
                    <Badge variant="warning" text="Warning" />
                    <Badge variant="error" text="Error" />
                    <Badge variant="info" text="Info" />
                    <Badge variant="accent" text="Accent" />
                    <Badge variant="accent" emphasis="solid" text="Accent solid" />
                </div>
            {:else if component.name === "Checkbox"}
                <div class="w-full space-y-4">
                    <Checkbox label="Accept terms and conditions" />
                    <Checkbox label="Email verified" checked={true} />
                    <Checkbox label="Review required" />
                    <Checkbox disabled={true} label="Disabled option" />
                </div>
            {:else if component.name === "Select"}
                <div class="w-full space-y-6">
                    <Select
                        label="Default (Searchable)"
                        placeholder="Choose an option"
                        searchable={true}
                        searchPlaceholder="Search options"
                        maxMenuHeight="50vh"
                        menuWidth="100%"
                        options={selectOptions}
                        bind:value={selectValue}
                    />
                    <Select
                        label="Default (No Search)"
                        placeholder="Choose an option"
                        searchable={false}
                        maxMenuHeight="50vh"
                        menuWidth="100%"
                        options={selectOptions}
                    />
                    <Select
                        label="Success"
                        placeholder="Choose an option"
                        variant="success"
                        message="Selection looks good"
                        searchable={true}
                        searchPlaceholder="Search options"
                        maxMenuHeight="50vh"
                        menuWidth="100%"
                        options={selectOptions}
                    />
                    <Select
                        label="Warning"
                        placeholder="Choose an option"
                        variant="warning"
                        message="Double-check your choice"
                        searchable={true}
                        searchPlaceholder="Search options"
                        maxMenuHeight="50vh"
                        menuWidth="100%"
                        options={selectOptions}
                    />
                    <Select
                        label="Error"
                        placeholder="Choose an option"
                        variant="error"
                        message="Please select a valid option"
                        searchable={true}
                        searchPlaceholder="Search options"
                        maxMenuHeight="50vh"
                        menuWidth="100%"
                        options={selectOptions}
                    />
                </div>
            {:else if component.name === "CodeBlock"}
                <div class="w-full">
                    <CodeBlock
                        code={sampleCode}
                        language="javascript"
                        showLineNumbers={true}
                    />
                </div>
            {:else if component.name === "CopyButton"}
                {#if exampleIndex === 0}
                    <p class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-sm [overflow-wrap:anywhere]">https://example.com/join/7F3K</span>
                        <CopyButton
                            value="https://example.com/join/7F3K"
                            copyLabel="Copy the invite link"
                            copiedLabel="Link copied"
                        />
                    </p>
                {:else if exampleIndex === 1}
                    <CopyButton value="7F3K" showLabel variant="outline" copyLabel="Copy the code" />
                {:else}
                    <div class="flex w-full flex-col gap-2">
                        <p class="flex items-center gap-2">
                            <span class="font-mono text-sm">7F3K</span>
                            <CopyButton value="7F3K" copyLabel="Copy the code" onresult={({ copied }) => (copyFailed = !copied)} />
                        </p>
                        <Alert variant="warning" live="always" open={copyFailed} message="Select the code and copy it by hand." />
                    </div>
                {/if}
            {:else if component.name === "FeatureCard"}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FeatureCard
                        icon={Zap}
                        title="Fast performance"
                        description="Lightning fast loading times with optimised code."
                    />
                    <FeatureCard
                        icon={ShieldCheck}
                        title="Secure by default"
                        description="End-to-end encryption and security best practices."
                    />
                    <FeatureCard
                        icon={Sparkles}
                        title="Easy to use"
                        description="Intuitive interface designed for productivity."
                    />
                </div>
            {:else if component.name === "Heading"}
                <div class="space-y-4">
                    <Heading level={1} text="Display Heading" />
                    <Heading level={2} text="Section Heading" />
                    <Heading level={3} text="Subtitle Heading" />
                    <Heading level={4} text="Subsection" />
                    <!-- `fit`: the same size in both, stepped down in the narrow one. -->
                    <div class="w-64 max-w-full rounded-container border border-border p-4">
                        <Heading level={3} size={1} text="Alexandra Lindqvist" fit />
                    </div>
                    <div class="w-44 max-w-full rounded-container border border-border p-4">
                        <Heading level={3} size={1} text="Alexandra Lindqvist" fit />
                    </div>
                    <!-- And with the line as tall as in the wide one. -->
                    <div class="w-44 max-w-full rounded-container border border-border p-4">
                        <Heading level={3} size={1} text="Alexandra Lindqvist" fit={{ keepLineHeight: true }} />
                    </div>
                    <!-- On up to two lines, no smaller than 1rem. -->
                    <div class="w-64 max-w-full rounded-container border border-border p-4">
                        <Heading level={3} size={1} text="The history of the archipelago ferries" fit={{ min: "1rem", lines: 2 }} />
                    </div>
                </div>
            {:else if component.name === "OptimizedImage"}
                <div class="w-full space-y-4">
                    <OptimizedImage
                        src="/vite.svg"
                        alt="Vite Logo"
                        width={200}
                        height={200}
                    />
                    <OptimizedImage
                        src="/svelte.svg"
                        alt="Svelte Logo"
                        width={150}
                        height={150}
                    />
                </div>
            {:else if component.name === "Skeleton"}
                {#if exampleIndex === 0}
                    <div class="w-full">
                        <Skeleton />
                    </div>
                {:else if exampleIndex === 1}
                    <div class="w-full">
                        <Skeleton variant="circle" />
                    </div>
                {:else if exampleIndex === 2}
                    <div class="w-full">
                        <Skeleton variant="block" />
                    </div>
                {:else if exampleIndex === 3}
                    <div class="w-full space-y-3">
                        <Skeleton width="50%" />
                        <Skeleton width={240} height={8} />
                        <Skeleton variant="block" class="w-64 max-w-full" />
                    </div>
                {:else if exampleIndex === 4}
                    <div class="flex w-full items-center gap-3">
                        <Skeleton variant="circle" />
                        <div class="flex-1 space-y-2">
                            <Skeleton variant="text" width="60%" />
                            <Skeleton variant="text" width="40%" />
                        </div>
                    </div>
                {:else if exampleIndex === 5}
                    <article class="w-full space-y-3">
                        <Skeleton variant="block" />
                        <Skeleton variant="text" width="70%" height={16} />
                        <div class="space-y-2">
                            <Skeleton variant="text" />
                            <Skeleton variant="text" width="85%" />
                        </div>
                    </article>
                {:else if exampleIndex === 6}
                    <SkeletonGroup class="flex w-full items-center gap-3">
                        <Skeleton variant="circle" />
                        <Skeleton lines={2} class="flex-1" />
                    </SkeletonGroup>
                {:else if exampleIndex === 7}
                    <div class="w-full">
                        <Skeleton lines={3} />
                    </div>
                {:else if exampleIndex === 8}
                    <div class="on-brand w-full rounded-container bg-action-primary p-4">
                        <Skeleton variant="block" tone="on-color" />
                    </div>
                {/if}
            {:else if component.name === "Toast"}
                {#if exampleIndex === 0}
                    <div class="w-full space-y-4">
                        <p class="text-sm text-description">
                            Triggers below call
                            <code
                                class="rounded bg-neutral-subtle px-1 py-0.5 font-mono text-xs"
                                >pushToast()</code
                            >. The live region is fixed bottom-right (same as a
                            real app).
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <Button
                                text="Success"
                                onclick={() =>
                                    pushToast({
                                        title: "Changes saved",
                                        message:
                                            "Some settings may take a few minutes to apply across your workspace.",
                                        type: "success",
                                    })}
                            />
                            <Button
                                variant="secondary"
                                text="Error"
                                onclick={() =>
                                    pushToast({
                                        title: "Something went wrong",
                                        message:
                                            "Try again or contact support if this persists.",
                                        type: "error",
                                    })}
                            />
                            <Button
                                variant="outline"
                                text="Warning"
                                onclick={() =>
                                    pushToast({
                                        title: "Please review",
                                        message:
                                            "Your draft has not been published yet.",
                                        type: "warning",
                                    })}
                            />
                            <Button
                                variant="ghost"
                                text="Info"
                                onclick={() =>
                                    pushToast({
                                        message: "Tip: use keyboard shortcuts.",
                                        type: "info",
                                    })}
                            />
                        </div>
                        <Toaster />
                    </div>
                {:else if exampleIndex === 1}
                    <div class="w-full space-y-4">
                        <p class="text-sm text-description">
                            Same surface as viewport toasts, but
                            <code
                                class="rounded bg-neutral-subtle px-1 py-0.5 font-mono text-xs"
                                >layout="inline"</code
                            >
                            keeps it in the document flow for docs and previews.
                        </p>
                        <div class="mx-auto flex w-full flex-col gap-4">
                            <Toast
                                layout="inline"
                                message="This is an info toast"
                                type="info"
                            />
                            <Toast
                                layout="inline"
                                message="Operation completed successfully!"
                                type="success"
                            />
                            <Toast
                                layout="inline"
                                message="Please review your input"
                                type="warning"
                            />
                            <Toast
                                layout="inline"
                                message="An error occurred"
                                type="error"
                            />
                        </div>
                    </div>
                {:else if exampleIndex === 2}
                    <div class="w-full space-y-4">
                        <p class="text-sm text-description">
                            The
                            <code
                                class="rounded bg-neutral-subtle px-1 py-0.5 font-mono text-xs"
                                >type</code
                            >
                            prop maps to semantic border and text colors.
                        </p>
                        <div
                            class="grid w-full min-w-0 grid-cols-1 gap-3 md:grid-cols-2"
                        >
                            <Toast
                                layout="inline"
                                message="Success"
                                type="success"
                            />
                            <Toast
                                layout="inline"
                                message="Error"
                                type="error"
                            />
                            <Toast
                                layout="inline"
                                message="Warning"
                                type="warning"
                            />
                            <Toast layout="inline" message="Info" type="info" />
                        </div>
                    </div>
                {/if}
            {:else if component.name === "Table"}
                <!-- Stacks below 640px; `data-label` is the label shown beside each value there. -->
                <Table caption="Q1 results" stacked="sm">
                    <thead class="border-b border-border bg-surface-elevated">
                        <tr>
                            <th class="px-4 py-3 font-medium text-headline"
                                >Region</th
                            >
                            <th class="px-4 py-3 font-medium text-headline"
                                >Revenue</th
                            >
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-border">
                        <tr>
                            <td class="px-4 py-3 text-body" data-label="Region">North</td>
                            <td class="px-4 py-3 text-body" data-label="Revenue">$12,400</td>
                        </tr>
                        <tr>
                            <td class="px-4 py-3 text-body" data-label="Region">South</td>
                            <td class="px-4 py-3 text-body" data-label="Revenue">$9,200</td>
                        </tr>
                    </tbody>
                </Table>
            {:else if component.name === "Toggle"}
                <div class="flex flex-wrap items-center gap-6">
                    <Toggle label="Email alerts" />
                    <Toggle label="Disabled" disabled />
                </div>
            {:else if component.name === "Textarea"}
                {#if exampleIndex === 2}
                    <div class="w-full space-y-3">
                        <Textarea label="Small" size="sm" rows={2} placeholder="Padding and text as on a small Input" />
                        <Textarea label="Medium" rows={2} placeholder="The default" />
                        <Textarea label="Large" size="lg" rows={2} placeholder="Padding and text as on a large Input" />
                    </div>
                {:else}
                    <div class="space-y-3">
                        <Textarea
                            label="Project notes"
                            placeholder="Add context for your team…"
                            rows={4}
                        />
                    </div>
                {/if}
            {:else if component.name === "Progress"}
                <div class="space-y-4">
                    <Progress value={62} max={100} label="Storage used" />
                    <Progress value={20} max={100} size="sm" aria-label="Upload" />
                </div>
            {:else if component.name === "CardHeader" || component.name === "CardContent" || component.name === "CardFooter"}
                <div class="">
                    <Card>
                        <CardHeader title="Team" subtitle="People and access" />
                        <CardContent>
                            <p class="text-sm text-description">
                                Invite colleagues and assign roles.
                            </p>
                        </CardContent>
                        <CardFooter>
                            <Button variant="outline" text="Manage members" />
                        </CardFooter>
                    </Card>
                </div>
            {:else if component.name === "ThemeToggle"}
                <div class="space-y-3">
                    <div class="flex items-center gap-3">
                        <ThemeToggle />
                        <Text tone="description" size="sm"
                            >Syncs with the site theme.</Text
                        >
                    </div>
                    <!-- A key of its own: this demo must not overwrite the
                    choice the site's own toggle stores under "theme". -->
                    <div class="flex items-center gap-3" data-testid="theme-toggle-three">
                        <ThemeToggle modes="three" storageKey="zabi-docs-theme-demo" />
                        <Text tone="description" size="sm"
                            >System, light, dark: writes data-theme.</Text
                        >
                    </div>
                </div>
            {:else if component.name === "Divider"}
                <div class="space-y-4">
                    <p class="text-sm text-body">Section A</p>
                    <Divider label="Or" />
                    <p class="text-sm text-body">Section B</p>
                </div>
            {:else if component.name === "Container"}
                <Container
                    maxWidth="md"
                    class="rounded-lg border border-border bg-surface-inset py-4 text-center"
                >
                    <Text tone="caption">Centered max-width container</Text>
                </Container>
            {:else if component.name === "Text"}
                <Text tone="headline" size="lg">Headline style</Text>
                <Text tone="description">
                    Supporting body copy uses the description tone.
                </Text>
                <div class="mt-4 w-44 max-w-full rounded-container border border-border p-4">
                    <Text size="lg" fit>Alexandra Lindqvist</Text>
                </div>
            {:else if component.name === "ActionPanel"}
                <ActionPanel
                    title="Webhooks"
                    description="Send events to your server when data changes."
                    href="/docs/webhooks"
                    badgeText="New"
                />
            {:else if component.name === "Toaster"}
                <!-- One for the page. This branch runs once per example, and a
                second Toaster drew every toast twice and announced it twice. -->
                {#if exampleIndex === 0}
                    <Toaster strings={toasterCustom ? toasterWords : undefined} />
                {/if}
                {#if exampleIndex === 2}
                    <!-- An app with its own words: its own text in the toast, and the
                    toaster's words through `strings`. This is where an app passes its translations. -->
                    <div class="flex flex-wrap gap-2">
                        <Button
                            text="Save draft"
                            onclick={() => {
                                toasterCustom = true;
                                pushToast({ message: "Draft saved.", type: "success" });
                            }}
                        />
                        <Button
                            variant="outline"
                            text="Error"
                            onclick={() => {
                                toasterCustom = true;
                                pushToast({
                                    message: "Could not save. Check your connection and try again.",
                                    detail: "The server did not answer within ten seconds.",
                                    type: "error",
                                    duration: 0,
                                });
                            }}
                        />
                    </div>
                {:else}
                    <div class="flex flex-wrap gap-2">
                        <Button
                            text="Push sample toast"
                            onclick={() =>
                                pushToast({
                                    message: "Your changes were saved.",
                                    type: "success",
                                    title: "Saved",
                                })}
                        />
                        <Button
                            variant="outline"
                            text="Push toast with Undo"
                            onclick={() =>
                                pushToast({
                                    title: "Project archived",
                                    message:
                                        "It is still in the archive, where you can restore it.",
                                    type: "success",
                                    action: {
                                        label: "Undo",
                                        onclick: () =>
                                            pushToast({
                                                message: "Project restored.",
                                                type: "info",
                                            }),
                                    },
                                })}
                        />
                    </div>
                {/if}
            {:else if component.name === "RadioGroup"}
                <RadioGroup
                    legend="Billing plan"
                    name="showcase-plan"
                    options={radioGroupDemoOptions}
                    bind:value={radioGroupDemoValue}
                />
                <p class="mt-2 text-xs text-description">
                    Selected: {radioGroupDemoValue}
                </p>
            {:else if component.name === "FormField"}
                <FormField
                    label="Work email"
                    description="Used for invoices and alerts."
                    error={formFieldDemoEmail &&
                    !formFieldDemoEmail.includes("@")
                        ? "Enter a valid email address."
                        : ""}
                >
                    {#snippet control(props)}
                        <Input
                            {...props}
                            type="email"
                            bind:value={formFieldDemoEmail}
                            hideLabel
                            label="Work email"
                            placeholder="you@company.com"
                        />
                    {/snippet}
                </FormField>
            {:else if component.name === "Header"}
                <Header
                    title="Button"
                    description="Primary and secondary actions for forms and toolbars."
                    category="atoms"
                    variantsStates={[
                        "primary",
                        "secondary",
                        "outline",
                        "ghost",
                    ]}
                />
            {:else if component.name === "EmptyState"}
                <EmptyState
                    title="No reports yet"
                    description="Create a report to see data here."
                >
                    {#snippet action()}
                        <Button variant="primary" text="Create report" />
                    {/snippet}
                </EmptyState>
                <div class="mt-6 rounded-container border border-border">
                    <EmptyState
                        size="compact"
                        headingLevel={3}
                        title="No comments"
                        description="Comments on this report will show up here."
                    />
                </div>
            {:else if component.name === "Page"}
                <Page class="max-w-lg">
                    <p class="text-sm text-description">
                        Wrap <code class="font-mono text-xs">Page</code> or pass
                        <code class="font-mono text-xs">class</code> so the route
                        sets reading width (<code class="font-mono text-xs"
                            >max-w-4xl</code
                        >
                        on docs pages).
                    </p>
                </Page>
            {:else if component.name === "Section"}
                <Section title="Highlights" background="muted" padding="md">
                    <p class="text-sm text-body">
                        Section provides titled bands with background and
                        spacing presets.
                    </p>
                </Section>
            {:else if ["NavigationMenuList", "NavigationMenuItem", "NavigationMenuTrigger", "NavigationMenuContent", "NavigationMenuLink"].includes(component.name)}
                <div class="min-w-0 overflow-x-auto py-2">
                    <NavigationMenu
                        viewport={false}
                        menuId="showcase-compound-nav"
                    >
                        <NavigationMenuList>
                            <NavigationMenuItem value="docs">
                                <NavigationMenuTrigger value="docs"
                                    >Docs</NavigationMenuTrigger
                                >
                                <NavigationMenuContent value="docs">
                                    <ul class="grid min-w-[12rem] gap-2 p-3">
                                        <li>
                                            <NavigationMenuLink href="/guide"
                                                >Guide</NavigationMenuLink
                                            >
                                        </li>
                                    </ul>
                                </NavigationMenuContent>
                            </NavigationMenuItem>
                        </NavigationMenuList>
                    </NavigationMenu>
                </div>
            {:else if component.name === "SidebarBrandHeader"}
                <div class="w-64 max-w-full rounded-xl border border-border bg-card p-3">
                    <SidebarBrandHeader brandName="Zabi" />
                </div>
            {:else if component.name === "SidebarFooter"}
                <div class="w-64 max-w-full rounded-xl border border-border bg-card">
                    <SidebarFooter
                        collapsed={false}
                        profileName="Alex Rivera"
                    />
                </div>
            {:else if component.name === "SidebarNavSection"}
                <div class="w-64 max-w-full rounded-xl border border-border bg-card p-2">
                    <SidebarNavSection
                        title="Workspace"
                        listAriaLabel="Workspace navigation"
                    >
                        <li class="rounded-md px-2 py-1.5 text-sm text-body">
                            Overview
                        </li>
                        <li class="rounded-md px-2 py-1.5 text-sm text-body">
                            Settings
                        </li>
                    </SidebarNavSection>
                </div>
            {:else if component.name === "ComponentDemo"}
                <div
                    class="rounded-lg border border-dashed border-border bg-surface-inset p-4"
                >
                    <p class="mb-3 text-sm text-description">
                        This site wraps each example in ComponentDemo: title,
                        preview, and a code toggle.
                    </p>
                    <Badge text="Preview area" />
                </div>
            {:else if component.name === "SidebarAccountPanel"}
                <div
                    class="max-h-[22rem] overflow-auto rounded-xl border border-border bg-card p-2"
                >
                    <SidebarAccountPanel
                        profileName="Alex Rivera"
                        profileEmail="alex@example.com"
                        variant="elevated"
                        widthClass="w-full sm:w-[320px]"
                    />
                </div>
            {:else if component.name === "Tooltip"}
                <div class="flex flex-wrap gap-4 items-center">
                    <Tooltip content="This is a tooltip">
                        <Button text="Hover me" />
                    </Tooltip>
                    <Tooltip content="Top tooltip" placement="top">
                        <Button variant="secondary" text="Top" />
                    </Tooltip>
                    <Tooltip content="Bottom tooltip" placement="bottom">
                        <Button variant="ghost" text="Bottom" />
                    </Tooltip>
                </div>
            {/if}
        </ComponentDemo>
    {/each}
</div>
