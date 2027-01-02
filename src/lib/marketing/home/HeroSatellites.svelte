<script lang="ts">
    import Rating from "../../../components/atoms/Rating.svelte";
    import Sparkline from "../../../components/atoms/Sparkline.svelte";
    import Stat from "../../../components/atoms/Stat.svelte";
    import SegmentedControl from "../../../components/molecules/SegmentedControl.svelte";

    /*
     * The front plane of the hero stage: small working components around the
     * invite form. Each sits in the stage's padding, clear of the form, and
     * moves away from it as the page scrolls (`--depth`, see motion.css), so
     * one never covers a control someone is using.
     *
     * Three nested boxes per satellite, one job each, because each job writes
     * a transform: the outer one is placed and scrolls (`m-depth`), the middle
     * one follows the pointer (`m-pointer`), the inner one is the entrance.
     */

    const series: Record<string, { total: number; points: number[] }> = {
        day: { total: 18, points: [2, 3, 2, 4, 3, 5, 4, 6] },
        week: { total: 128, points: [12, 14, 13, 17, 16, 21, 19, 24] },
        month: { total: 512, points: [90, 84, 96, 110, 104, 126, 131, 148] },
    };

    let range = $state("week");
    let stars = $state<number | null>(4);

    const shown = $derived(series[range] ?? series.week);
</script>

<div class="satellites" role="group" aria-label="More live components">
    <div class="satellite satellite-stat m-depth" style="--depth: 70">
        <div class="m-pointer" style="--pointer-depth: -10">
            <div class="plate" data-zabi-entrance="rise" style="--zabi-reveal-index: 5">
                <Stat value={shown.total} label="Tasks done" size="sm" />
                <Sparkline
                    points={shown.points}
                    label={`Tasks done per ${range}: rising`}
                    color="primary"
                    class="h-8 w-20"
                />
            </div>
        </div>
    </div>

    <div class="satellite satellite-range m-depth" style="--depth: -36">
        <div class="m-pointer" style="--pointer-depth: 12">
            <div class="plate" data-zabi-entrance="rise" style="--zabi-reveal-index: 6">
                <SegmentedControl
                    aria-label="Range for tasks done"
                    fullWidth={false}
                    size="sm"
                    bind:value={range}
                    options={[
                        { value: "day", label: "Day" },
                        { value: "week", label: "Week" },
                        { value: "month", label: "Month" },
                    ]}
                />
            </div>
        </div>
    </div>

    <div class="satellite satellite-rating m-depth" style="--depth: -64">
        <div class="m-pointer" style="--pointer-depth: -14">
            <div class="plate" data-zabi-entrance="rise" style="--zabi-reveal-index: 7">
                <Rating label="Rate this form" hideLabel size="sm" bind:value={stars} />
            </div>
        </div>
    </div>
</div>

<style>
    /* No box of its own: the satellites are placed against the stage. */
    .satellites {
        display: contents;
    }

    .satellite {
        position: absolute;
        z-index: 1;
    }

    .plate {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.625rem 0.875rem;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-container);
        background-color: var(--color-card);
        box-shadow: var(--shadow-lg);
    }

    /* Above the form, to the right. */
    .satellite-stat {
        top: 0.5rem;
        right: 0.75rem;
    }

    /* Below the form, to the left. */
    .satellite-range {
        bottom: 0.75rem;
        left: 0.75rem;
    }

    /* Below the form, to the right: room for it from `sm` up. */
    .satellite-rating {
        display: none;
        bottom: 1.5rem;
        right: 1.5rem;
    }

    @media (min-width: 640px) {
        .satellite-stat {
            top: 0.75rem;
            right: 1.5rem;
        }

        .satellite-range {
            bottom: 1rem;
            left: 1.5rem;
        }

        .satellite-rating {
            display: block;
        }
    }

    @media (min-width: 1280px) {
        .satellite-stat {
            right: -1.5rem;
        }

        .satellite-range {
            left: -2.5rem;
        }

        .satellite-rating {
            right: -1rem;
        }
    }
</style>
