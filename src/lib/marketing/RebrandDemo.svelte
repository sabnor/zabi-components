<script lang="ts">
    import Button from "../../components/atoms/Button.svelte";
    import Card from "../../components/atoms/Card.svelte";
    import Checkbox from "../../components/atoms/Checkbox.svelte";
    import CodeBlock from "../../components/atoms/CodeBlock.svelte";
    import Input from "../../components/atoms/Input.svelte";
    import Progress from "../../components/atoms/Progress.svelte";

    import LookPicker from "./LookPicker.svelte";
    import { settingsCode } from "./brand-accents";
    import { brand } from "./brand-state.svelte";

    /** The home page's proof: pick a look, and read everything it took to make it. */
    let checked = $state(true);
</script>

<Card size="lg" class="min-w-0">
    <LookPicker legend="Look" />
    <div class="mt-8 space-y-6">
        <Input label="Project name" placeholder="Northwind" class="min-w-0" />
        <Checkbox label="Notify the team" bind:checked />
        <Progress label="Setup" value={64} />
        <div class="flex flex-wrap gap-3">
            <Button variant="primary">Create project</Button>
            <Button variant="secondary">Save draft</Button>
        </div>
    </div>
    <!-- One height for every look, so choosing one does not move the page. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
        class="focus-ring mt-8 h-64 overflow-y-auto rounded-container"
        tabindex={brand.accent === "default" ? undefined : 0}
        role="region"
        aria-label="Settings of this look"
        data-testid="look-settings"
    >
        <CodeBlock class="[&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere" code={settingsCode(brand.accent)} language="js" copyLabel="Copy the settings of this look" />
    </div>
</Card>
