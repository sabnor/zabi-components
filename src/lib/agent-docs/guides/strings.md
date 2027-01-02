# Texts and other languages

Every word a component says by itself, shown or only read out by a screen reader, has an English default and can be replaced. The library ships no translations: the app supplies its own words.

## Once, for the whole app: `ZabiStringsProvider`

Wrap the app in a [ZabiStringsProvider](component:ZabiStringsProvider). Every component inside uses its words, without a prop on any of them.

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
    import { Toaster, ZabiStringsProvider, type ZabiStrings } from "zabi-components";

    let { children } = $props();

    const sv: ZabiStrings = {
        // Words that many components' single-text props default to.
        common: {
            close: "Stäng",
            back: "Tillbaka",
            cancel: "Avbryt",
            confirm: "Bekräfta",
            search: "Sök…",
        },
        // One entry per component that has a `strings` object, with that component's keys.
        select: {
            placeholder: "Välj ett alternativ",
            noResults: "Inga träffar",
        },
        calendar: {
            previousMonth: "Föregående månad",
            nextMonth: "Nästa månad",
        },
    };
</script>

<ZabiStringsProvider strings={sv}>
    {@render children()}
    <Toaster />
</ZabiStringsProvider>
```

- `common` holds the words many components share: `close`, `back`, `expand`, `collapse`, `required`, `showPassword`, `search`, `confirm`, `cancel`, `working`, `signOut`, `chartCategory`, `chartValue`, `chartShare`, `chartNote`, `chartCompare`, `chartEstimated`. The type is `ZabiCommonStrings`.
- Each other entry is named after a component in camelCase (`select`, `stepper`, `multiSelect`, `numberField`, `toaster`, …) and takes the keys of that component's `strings` prop. The component's file lists them. The type of the whole object is `ZabiStrings`.
- Leave out what the app does not use. What is left out stays English.
- Mount [Toaster](component:Toaster) inside the provider, or it says its own words in English.
- A provider inside another replaces only the words it gives, for its part of the page.

## What a component says, in order

The later wins:

1. its built-in English;
2. the provider's entry for it, or `common` for a single-text prop such as `closeLabel`;
3. the `strings` object passed to that one component;
4. a single-text prop passed to it (`closeLabel="Stäng"`).

So prefer the provider. Pass `strings` or a label prop on one component only when that instance needs different words.

## Not behind the provider

The names of landmarks and regions say what a part of the app is, so the app gives them on the component: `aria-label` on SidebarNavigation, NavigationMenu, List and Toaster, `label` on PhotoViewer, Stepper and BottomTabBar. Text the app passes in (a title, a toast's message, option labels) is the app's already.

## In app code

`getZabiStrings()` gives app code the same words: call it while a component initialises and read `.current` where they are used.

Dates and times as text in a named language: `formatDate("2026-10-06", "sv")` and `formatTime("19:00", "sv")`, both exported from `zabi-components`.

The full list of entries and of the text props per component is in [README.md](pkg:README.md#texts-and-other-languages).
