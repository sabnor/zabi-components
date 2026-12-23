/**
 * The charts as they were drawn before 10.0 added the reference line, the
 * dashed series, the labelled point, the horizontal bars, the baseline and
 * the second value. None of these cases gives a new prop, so what each one
 * renders must stay what `charts-before-10.json` holds.
 */
const xLabels = ["v. 36", "v. 37", "v. 38", "v. 39"];
const series = [
    { name: "Vårt lag", points: [62, 68, 71, 66] },
    { name: "Snitt", points: [58, null, 59, 63] },
];
const line = { label: "Rätt svar", xTitle: "Vecka", xLabels, series, locale: "en" };

export const LINE_CASES: Record<string, Record<string, unknown>> = {
    plain: line,
    percent: { ...line, yMin: 0, yMax: 100, yFormat: "percent" },
    "one series with a value title": { ...line, series: [series[0]], valueTitle: "Rätt" },
    "one series with a key": { ...line, series: [series[0]], legend: true },
    "no markers, table shown, caption hidden": { ...line, markers: false, showTable: true, labelHidden: true },
    "own colours": { ...line, series: [{ ...series[0], color: "success" }, { ...series[1], color: "#c2410c" }] },
    "last three points": { ...line, visible: 3 },
    glass: { ...line, glass: true, height: 180, class: "mt-4", id: "stats" },
    "one point": { label: "En", xLabels: ["a"], series: [{ name: "s", points: [4] }], locale: "en" },
    "below zero": { label: "Saldo", series: [{ name: "s", points: [-4, 0, 3, -1] }], locale: "en" },
    "no series": { label: "Tom", series: [] },
    "many points": {
        label: "Lag",
        xLabels: Array.from({ length: 30 }, (_, index) => `${index + 1} sep`),
        series: [{ name: "Lag", points: Array.from({ length: 30 }, (_, index) => (index * 7) % 11) }],
        locale: "en",
    },
};

const data = [
    { label: "R1", value: 7 },
    { label: "R2", value: 9, color: "success" },
    { label: "R3", value: 4 },
];
const bar = { label: "Poäng per runda", categoryTitle: "Runda", valueTitle: "Poäng", data, locale: "en" };

export const BAR_CASES: Record<string, Record<string, unknown>> = {
    plain: bar,
    "default headings": { label: "Poäng", data, locale: "en" },
    "tracks up to yMax": { ...bar, yMax: 10 },
    percent: { ...bar, yFormat: "percent", yMax: 100, color: "accent" },
    "below zero": { label: "Förändring", data: [{ label: "Mån", value: 3 }, { label: "Tis", value: -2 }, { label: "Ons", value: 0 }], locale: "en" },
    "all below zero": { label: "Förlust", data: [{ label: "a", value: -3 }, { label: "b", value: -8 }], locale: "en" },
    "no values, table shown, caption hidden": { ...bar, showValues: false, showTable: true, labelHidden: true },
    glass: { ...bar, glass: true, height: 180, class: "mt-4", id: "rounds" },
    "one bar": { label: "En", data: [{ label: "a", value: 5 }], locale: "en" },
    "a bar of nothing": { label: "Noll", data: [{ label: "a", value: 0 }], locale: "en" },
    "no data": { label: "Tom", data: [] },
    "many bars": {
        label: "Dagar",
        data: Array.from({ length: 40 }, (_, index) => ({ label: `Dag ${index + 1}`, value: (index * 7) % 13 })),
        locale: "en",
    },
};
