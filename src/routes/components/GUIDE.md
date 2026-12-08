# Components showcase (`/components`)

This route is the **interactive catalog** for Zabi Components. It mirrors the data in `src/lib/showcase/components-catalog.ts` and renders live demos plus a **Props** table per component.

## URL routing

- **`/components`** — the index: every component by layer with its one-line description, a filter field, and the components new in the current release line first (`newComponents` in `src/lib/marketing/content.ts`).
- **`/components/{Name}`** — live page for that component, e.g. **`/components/SidebarNavigation`**. Names match `ComponentMetadata.name` (PascalCase). Wrong casing is corrected with a 301 to the canonical name. Unknown names return **404**.
- **`?catalog=atoms|molecules|organisms`** — narrows the left list to one category, and stays in the address while you open components in it. With no query the list shows every component and **All** is marked.

Category rows are ordinary links to the first component of that category (with `?catalog=` for every row except **All**).

## Layout

- **Left column**: `SidebarNavigation` drives category and component selection. Search filters both category rows and the component list. The active category is highlighted via `activePrimaryHref` so nested selection stays clear.
- **Main column**: Header (name, description, badges, variants), the examples rendered by `ComponentShowcaseExampleDemos`, then the props table.

On small viewports, the sidebar is a drawer; use the menu control to open it.

### Left navigation (what users see)

The catalog rail is intentionally split into two groups:

1. **Categories (primary)** — Rows such as Atoms, Molecules, Organisms, All. Choosing one updates which components appear below. Badge values show how many components are in that category (or total when “All” is selected).
2. **Components (secondary)** — The full list for the active category. Choosing a row loads that component’s detail, demos, and props table in the main column.
3. **Search** — A single field that filters **both** category names and component names so you can jump quickly without expanding sections manually.

On **mobile**, the same `SidebarNavigation` instance opens inside the drawer when you tap ☰ **Browse components**.

Maintainer-oriented detail lives in this file; the showcase UI does not duplicate long copy on the page.

## Organisms: naming

| Export | Role |
|--------|------|
| **`TopNavbar`** | Horizontal **top** bar: brand, links, theme toggle, mobile menu. Use `embedded` for a link-only strip inside your own header. Types: `TopNavbarNavItem`. |
| **`SidebarNavigation`** | **Vertical** app rail: optional brand/logo, search, grouped items (`section`), primary vs `group: "secondary"`, profile launcher. Props: `layout` (`rail` \| `card`), `mode` (`expanded` \| `collapsed`). For side panels (account/project pickers), use `onProfileClick` + `profilePanelOpen` + `profilePanelControlsId` and render a panel next to the sidebar (same pattern as the project picker). |
| **`SidebarPanel`** | Picker next to the sidebar when search is button-triggered; `variant` `plain` \| `elevated` aligns with `SidebarNavigation` `layout="card"`. |
| **`SidebarAccountPanel`** | Prebuilt “account menu” panel built on `SidebarPanel` (Account, Theme toggle, Log out). Intended to be rendered **next to** `SidebarNavigation` when the profile launcher is clicked. |

Do not confuse **TopNavbar** (header) with **SidebarNavigation** (side rail).

## Molecules used by the sidebar

- **`SidebarBrandHeader`** — optional logo + wordmark (or monogram when collapsed).
- **`SidebarNavSection`** — section title + list; used internally by `SidebarNavigation`.

## Maintaining the catalog

1. Add or edit entries in **`components-catalog.ts`** (name, description, `props[]`, `examples[]`, `variants`). The landing page and the docs page count and list components from this catalog, so nothing else needs a number changed.
2. Give the component a live demo. There are two places, and `ComponentShowcaseExampleDemos.svelte` looks in this order:
   - **`demos/registry.ts`** — the way to add one now. Write `demos/<Name>Demo.svelte`, which receives `exampleIndex` (one demo component renders every example of its catalog entry, by index) and the shared state in `demos/types.ts`, then add it to the `registry` map under the catalog name. A registered demo wins over a branch.
   - **A `{:else if component.name === "…"}` branch in `ComponentShowcaseExampleDemos.svelte`** — how the older components are still rendered. Those branches stay until they are moved; do not add new ones.
3. Add Storybook stories under **`src/stories/`** for isolated development (`npm run storybook`), and list the component in `src/stories/README.md`.

## Related docs

- **`/docs`** — install, quick start, quality checks.
- **Storybook** — controls and autodocs for each story.
- **`THEME.md`** (repo root) — theme tokens and Tailwind setup.
