import type { Meta, StoryObj } from '@storybook/sveltekit';
import BarChart from '../../components/molecules/BarChart.svelte';

const data = [
    { label: 'R1', value: 7 },
    { label: 'R2', value: 9 },
    { label: 'R3', value: 4 },
    { label: 'R4', value: 8 },
    { label: 'R5', value: 6 }
];

const meta = {
    title: 'Design System/Molecules/BarChart',
    component: BarChart,
    parameters: {
        docs: {
            description: {
                component:
                    'A bar chart of one set of values, drawn as plain SVG: upright bars from a zero line, a label under each and its value over it. A `figure` whose caption is `label`; the drawing is hidden from assistive technology and the same numbers are in a real table (off screen unless `showTable`). The bars are one colour, `--zabi-chart-1` unless `color` or a datum says otherwise.'
            }
        }
    },
    tags: ['autodocs'],
    argTypes: {
        color: { control: 'select', options: [undefined, 'primary', 'accent', 'success', 'warning', 'error', 'info', 'neutral'] }
    }
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    args: { label: 'Poäng per runda', categoryTitle: 'Runda', valueTitle: 'Poäng', data, yMax: 10 }
};

/** The chart on a panel of the thick material. It needs a wash, a tint or a picture behind it to read as glass. */
export const Glass: Story = {
    args: { glass: true, label: 'Poäng per runda', categoryTitle: 'Runda', valueTitle: 'Poäng', data, yMax: 10 }
};

export const Percent: Story = {
    args: {
        label: 'Rätt svar per kategori',
        yFormat: 'percent',
        yMax: 100,
        color: 'accent',
        data: [
            { label: 'Musik', value: 82 },
            { label: 'Sport', value: 45 },
            { label: 'Historia', value: 67 },
            { label: 'Film', value: 73 }
        ]
    }
};

export const OneBarPickedOut: Story = {
    args: { label: 'Poäng per runda', data: data.map((bar, index) => (index === 1 ? { ...bar, color: 'success' } : bar)) }
};

export const BelowZero: Story = {
    args: {
        label: 'Förändring mot förra veckan',
        data: [
            { label: 'Mån', value: 3 },
            { label: 'Tis', value: -2 },
            { label: 'Ons', value: 5 },
            { label: 'Tor', value: -4 }
        ]
    }
};

export const TableShown: Story = { args: { label: 'Poäng per runda', data, showTable: true, height: 180 } };

const budget = [
    { label: 'Mat och hushåll', value: 112, compare: 104 },
    { label: 'Resor till och från jobbet', value: 86, compare: 95 },
    { label: 'Nöjen', value: 100, compare: 120 },
    { label: 'El och värme', value: 93, compare: 90 }
];

/** Bars that lie in rows, each under its own label. The drawing is as tall as its rows. */
export const Horizontal: Story = {
    args: { orientation: 'horizontal', label: 'Poäng per runda', categoryTitle: 'Runda', valueTitle: 'Poäng', data }
};

/** Lying bars in tracks up to `yMax`: so many of so many, as a list of `Progress`. */
export const HorizontalWithTracks: Story = {
    args: { orientation: 'horizontal', label: 'Poäng per runda', data, yMax: 10 }
};

/** Each post as a share of its budget: the bars start at the budget and go either way, and the mark is last month. */
export const AgainstABudget: Story = {
    args: {
        orientation: 'horizontal',
        label: 'Utfall mot budget',
        categoryTitle: 'Post',
        valueTitle: 'Utfall',
        compareTitle: 'Förra månaden',
        yFormat: 'percent',
        baseline: { value: 100, label: 'Budget' },
        data: budget,
        showTable: true
    }
};

/** The same in a right-to-left page: a higher value is further left, and the labels start at the right. */
export const AgainstABudgetRightToLeft: Story = {
    args: { ...AgainstABudget.args, dir: 'rtl', showTable: false }
};

/** A baseline under upright bars: up for more, down for less, the baseline named in the key and the mark a goal. */
export const UpAndDownFromABaseline: Story = {
    args: {
        label: 'Poäng mot snittet',
        categoryTitle: 'Runda',
        valueTitle: 'Poäng',
        compareTitle: 'Mål',
        baseline: { value: 6, label: 'Snitt' },
        data: data.map((bar, index) => ({ ...bar, compare: [8, 8, 6, 7, 6][index] }))
    }
};

/** A baseline outside the data: the axis grows to hold it and every bar goes one way. */
export const BaselineOutsideTheData: Story = {
    args: { orientation: 'horizontal', label: 'Poäng mot taket', baseline: { value: 12, label: 'Tak' }, data }
};

/** One label longer than the chart is wide is cut with an ellipsis; the table has it whole. */
export const LongLabels: Story = {
    args: {
        orientation: 'horizontal',
        label: 'Utfall per post',
        data: [
            { label: 'Mat, hushåll och allt annat som köps i mataffären under en vanlig månad med två vuxna och tre barn hemma', value: 5400 },
            { label: 'Resor', value: 1200 }
        ]
    }
};

const forecast = [
    { label: 'Mån', value: 12 },
    { label: 'Tis', value: 18 },
    { label: 'Ons', value: 15, estimated: 6 },
    { label: 'Tor', value: 22, estimated: 22 }
];

/** `estimated` is how much of `value` is an estimate: that part of the bar is striped, and the key and the table name it. */
export const WithAnEstimatedPart: Story = {
    args: { label: 'Sålda biljetter per dag', categoryTitle: 'Dag', valueTitle: 'Biljetter', estimatedTitle: 'Varav prognos', data: forecast, showTable: true }
};

/** The same bars lying, in tracks up to `yMax`, with a goal marked across each. */
export const WithAnEstimatedPartLying: Story = {
    args: {
        orientation: 'horizontal',
        label: 'Sålda biljetter per dag',
        estimatedTitle: 'Varav prognos',
        compareTitle: 'Mål',
        yMax: 25,
        data: forecast.map((bar) => ({ ...bar, compare: 16 }))
    }
};
