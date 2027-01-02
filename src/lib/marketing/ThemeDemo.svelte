<script lang="ts">
    import Badge from "../../components/atoms/Badge.svelte";
    import Button from "../../components/atoms/Button.svelte";
    import Card from "../../components/atoms/Card.svelte";
    import Checkbox from "../../components/atoms/Checkbox.svelte";
    import Heading from "../../components/atoms/Heading.svelte";
    import Input from "../../components/atoms/Input.svelte";
    import Progress from "../../components/atoms/Progress.svelte";
    import Text from "../../components/atoms/Text.svelte";
    import ThemeToggle from "../../components/atoms/ThemeToggle.svelte";
    import CodeBlock from "../../components/atoms/CodeBlock.svelte";

    import LookPicker from "./LookPicker.svelte";
    import { settingsCode } from "./brand-accents";
    import { brand } from "./brand-state.svelte";

    /**
     * The live demo on the theming page. The picker sets the same state as the
     * menu in the top bar, so the look goes on the document: the whole page,
     * the top bar and every other page follow, in light and in dark.
     */
    let remember = $state(true);
</script>

<div
    class="rounded-container border border-border bg-surface-raised p-4 shadow-sm sm:p-6"
    data-testid="theme-demo"
>
    <div class="flex flex-col gap-6">
        <LookPicker legend="Look" />
        <div class="flex items-center gap-3">
            <span class="text-sm font-semibold text-label">Light or dark</span>
            <ThemeToggle variant="outline" />
        </div>
    </div>

    <Card class="mt-6" variant="outlined">
        <div class="space-y-6">
            <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                    <Heading level={3} size={4}>Tonight's round</Heading>
                    <Text tone="description" class="mt-1">
                        Ten questions, one walk. Starts at the harbour.
                    </Text>
                </div>
                <Badge variant="info" text="Open" />
            </div>
            <Input label="Team name" placeholder="The Night Owls" class="min-w-0" />
            <div class="flex flex-wrap items-center gap-6">
                <Checkbox class="min-w-0" label="Remember this team" bind:checked={remember} />
                <a
                    class="focus-ring relative rounded-sm text-sm font-semibold text-link underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 hover:text-link-hover"
                    href="#tokens"
                >
                    Which tokens did that?
                </a>
            </div>
            <Progress label="Answered" value={60} />
            <div class="flex flex-wrap gap-3">
                <Button variant="primary">Start the round</Button>
                <Button variant="secondary">Invite a friend</Button>
            </div>
        </div>
    </Card>

    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
        class="focus-ring mt-6 h-64 overflow-y-auto rounded-container"
        tabindex={brand.accent === "default" ? undefined : 0}
        role="region"
        aria-label="Settings of this look"
        data-testid="look-settings"
    >
        <CodeBlock class="[&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere" code={settingsCode(brand.accent)} language="js" copyLabel="Copy the settings of this look" />
    </div>
</div>
