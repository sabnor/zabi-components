<script lang="ts">
    import Button from "../../../components/atoms/Button.svelte";
    import Input from "../../../components/atoms/Input.svelte";
    import Textarea from "../../../components/atoms/Textarea.svelte";
    import BottomSheet from "../../../components/molecules/BottomSheet.svelte";
    import ConfirmDialog from "../../../components/molecules/ConfirmDialog.svelte";
    import type { BottomSheetSnap } from "../../../components/util/bottom-sheet.js";
    import type { DemoRendererProps } from "./types";

    let { exampleIndex }: DemoRendererProps = $props();

    /** Long enough to scroll inside the sheet at either height. */
    const teams = Array.from({ length: 30 }, (_, index) => `Team ${index + 1}`);

    let open = $state(false);
    let snap = $state<BottomSheetSnap>("half");
    let chosen = $state("Team 1");
    let lastClose = $state("none yet");

    let termsOpen = $state(false);

    let formOpen = $state(false);
    let teamName = $state("");
    let savedName = $state("none yet");

    let noteOpen = $state(false);
    let note = $state("");
    let asking = $state(false);
    let answer: (leave: boolean) => void = () => {};

    /** Asks once something is typed; the ConfirmDialog answers. */
    function mayClose() {
        if (!note) return true;
        asking = true;
        return new Promise<boolean>((resolve) => (answer = resolve));
    }

    function choose(team: string) {
        chosen = team;
    }

    function saveName() {
        savedName = teamName || "none yet";
        formOpen = false;
    }
</script>

{#if exampleIndex === 0}
    <div class="w-full space-y-3">
        <Button onclick={() => (open = true)} data-testid="bottom-sheet-demo-open">
            Choose a team
        </Button>
        <p class="text-sm text-description" data-testid="bottom-sheet-demo-state">
            Chosen: {chosen}. Snap: {snap}. Last close: {lastClose}.
        </p>
        <BottomSheet
            bind:open={open}
            bind:snap
            title="Choose a team"
            description="The grip drags the sheet, or press it to change its height."
            onclose={({ reason }) => (lastClose = reason)}
            data-testid="bottom-sheet-demo"
        >
            <ul class="m-0 list-none space-y-[8px] p-0">
                {#each teams as team (team)}
                    <li>
                        <Button
                            variant={team === chosen ? "secondary" : "ghost"}
                            fullWidth
                            size="lg"
                            aria-pressed={team === chosen}
                            onclick={() => choose(team)}
                        >
                            {team}
                        </Button>
                    </li>
                {/each}
            </ul>
            {#snippet footer()}
                <Button size="lg" onclick={() => (open = false)}>Done</Button>
            {/snippet}
        </BottomSheet>
    </div>
{:else if exampleIndex === 1}
    <div class="w-full space-y-3">
        <Button onclick={() => (formOpen = true)} data-testid="bottom-sheet-demo-form-open">
            Rename team
        </Button>
        <p class="text-sm text-description" data-testid="bottom-sheet-demo-form-state">
            Saved name: {savedName}
        </p>
        <BottomSheet
            bind:open={formOpen}
            title="Rename team"
            snapPoints={["half"]}
            initialFocus="#bottom-sheet-demo-name"
            closeLabel="Cancel"
            data-testid="bottom-sheet-demo-form"
        >
            <Input id="bottom-sheet-demo-name" label="Team name" bind:value={teamName} />
            {#snippet footer()}
                <Button variant="ghost" size="lg" onclick={() => (formOpen = false)}>Cancel</Button>
                <Button size="lg" onclick={saveName}>Save</Button>
            {/snippet}
        </BottomSheet>
    </div>
{:else if exampleIndex === 2}
    <div class="w-full">
        <Button onclick={() => (termsOpen = true)} data-testid="bottom-sheet-demo-terms-open">
            Read the rules
        </Button>
        <BottomSheet
            bind:open={termsOpen}
            title="Rules"
            fit
            fitMax={0.85}
            headerHairline
            focusOnOpen="panel"
            data-testid="bottom-sheet-demo-terms"
        >
            <ol class="m-0 space-y-3 ps-5">
                {#each teams as team (team)}
                    <li>{team} plays one round, then passes the turn on.</li>
                {/each}
            </ol>
        </BottomSheet>
    </div>
{:else}
    <div class="w-full">
        <Button onclick={() => (noteOpen = true)} data-testid="bottom-sheet-demo-note-open">Write a note</Button>
        <BottomSheet
            bind:open={noteOpen}
            title="Note"
            initialFocus="#bottom-sheet-demo-note"
            onbeforeclose={mayClose}
            onclose={() => (note = "")}
            data-testid="bottom-sheet-demo-note-sheet"
        >
            <Textarea id="bottom-sheet-demo-note" label="Note" bind:value={note} />
        </BottomSheet>
        <ConfirmDialog
            bind:open={asking}
            title="Leave without saving?"
            message="What you typed is lost."
            confirmLabel="Leave"
            cancelLabel="Keep writing"
            confirmVariant="ghost"
            cancelVariant="primary"
            onconfirm={() => answer(true)}
            oncancel={() => answer(false)}
        />
    </div>
{/if}
