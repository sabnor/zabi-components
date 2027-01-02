<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Select from "../../../components/atoms/Select.svelte";
    import Textarea from "../../../components/atoms/Textarea.svelte";
    import Combobox from "../../../components/molecules/Combobox.svelte";
    import MultiSelect from "../../../components/molecules/MultiSelect.svelte";

    /** Words with no place to break, and the room under a text area: for playwright/long-words.spec.ts. */
    const long = "Abcdefghij".repeat(6);
    const options = [{ value: "long", label: long }, { value: "short", label: "Short" }];
    let chosen = $state("short");
    let many = $state<string[]>([]);
    let found = $state("");
    let notes = $state("https://example.com/" + "abcdefghij".repeat(6));
</script>

<svelte:head><title>Long words</title></svelte:head>

<main class="p-4">
    <form class="grid gap-4" data-testid="form">
        <Input label="Title" />
        <Textarea label="Notes" autogrow rows={1} bind:value={notes} />
        <Select label="List" {options} bind:value={chosen} native={false} />
        <MultiSelect label="Lists" {options} bind:value={many} />
        <Combobox label="Find" search={() => options} bind:value={found} />
    </form>
    <div class="mt-8 flex items-end gap-2" data-testid="row">
        <div class="min-w-0 flex-1"><Textarea label="Message" hideLabel rows={1} autogrow /></div>
        <Button text="Send" />
    </div>
    <div class="mt-8 flex" data-testid="content-width"><Textarea label="Short note" autogrow rows={1} /></div>
</main>
