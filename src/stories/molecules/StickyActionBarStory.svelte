<script lang="ts">
    import Bell from '@lucide/svelte/icons/bell';
    import House from '@lucide/svelte/icons/house';
    import Trophy from '@lucide/svelte/icons/trophy';
    import BottomTabBar from '../../components/molecules/BottomTabBar.svelte';
    import Button from '../../components/atoms/Button.svelte';
    import Input from '../../components/atoms/Input.svelte';
    import Textarea from '../../components/atoms/Textarea.svelte';
    import StickyActionBar from '../../components/molecules/StickyActionBar.svelte';

    interface Props {
        /** Accessible name of the bar; makes it a group. */
        label?: string;
        /** Add a second, quieter action. */
        withSecondary?: boolean;
        /** Only two fields, so the form is shorter than the frame. */
        shortForm?: boolean;
        /** A tab bar fixed over the form, with no AppShell, and `aboveTabBar`. */
        withTabs?: boolean;
        /** Lets go of the bottom on a screen at most this tall. */
        letGoBelow?: string;
        /** Width of the phone frame in px. */
        frameWidth?: 320 | 360 | 390;
    }

    let { label, withSecondary = false, shortForm = false, withTabs = false, letGoBelow = undefined, frameWidth = 360 }: Props = $props();

    let visit = $state({ place: 'The Crown', team: '', players: '', notes: '' });
    let note = $state('Nothing saved yet.');

    function save(event: SubmitEvent) {
        event.preventDefault();
        note = `Saved the visit to ${visit.place}.`;
    }
</script>

<!-- A phone-sized frame that scrolls, so the bar has something to stick to.
The form is a column as tall as the frame, so the bar is at the bottom of it
even when the fields end sooner. -->
<div class="space-y-3">
    <!-- A box with a transform is what a fixed bar in it is placed in: the tab
    bar is fixed to the frame, not to the page of the story. -->
    <div
        class="relative h-[32rem] transform-gpu overflow-hidden rounded-container border border-border bg-background"
        style="width: {frameWidth}px;"
    >
    <div class="h-full overflow-y-auto">
        <form class="flex min-h-full flex-col" onsubmit={save}>
            <div class="space-y-4 p-4">
                <Input label="Place" bind:value={visit.place} />
                <Input label="Team" bind:value={visit.team} />
                {#if !shortForm}
                    <Input label="Players" bind:value={visit.players} />
                    <Textarea label="Notes" bind:value={visit.notes} />
                    <Textarea label="More notes" />
                {/if}
            </div>
            <StickyActionBar {label} aboveTabBar={withTabs} shortScreen={letGoBelow ? { maxHeight: letGoBelow } : "stick"}>
                {#if withSecondary}
                    <Button variant="ghost" size="lg" onclick={() => (note = 'Draft kept.')}>
                        Save draft
                    </Button>
                    <Button type="submit" size="lg">Save visit</Button>
                {:else}
                    <Button type="submit" size="lg" fullWidth>Save visit</Button>
                {/if}
            </StickyActionBar>
        </form>
        {#if withTabs}
            <div class="h-16"></div>
        {/if}
    </div>
    {#if withTabs}
        <BottomTabBar
            active="/quiz"
            onclick={(event) => event.preventDefault()}
            items={[
                { href: '/home', label: 'Home', icon: House },
                { href: '/quiz', label: 'Quiz', icon: Trophy },
                { href: '/inbox', label: 'Inbox', icon: Bell },
            ]}
        />
    {/if}
    </div>
    <p class="text-sm text-description">{note}</p>
</div>
