/**
 * Top-level folders Tailwind must not read while it builds dist/zabi-components.css.
 *
 * Tailwind scans from the repository root, so that file holds every class it finds in any
 * text file there: the components, and also the site, the tests and the docs. Published
 * versions have carried those classes and an app may use one, so they stay. The folders
 * named here were added to the repository after 9.1.0 and are neither the library nor the
 * site: no published file ever held a class that only they use, and none should start to.
 * tests/theme-output.test.js (`npm run test:themes`) fails when the repository gains a top-level folder that
 * is in neither list, and when a class used only in examples/ is in the built file.
 *
 * Only this build takes the lines. The site and Storybook read src/app.css as it is, so
 * their CSS still holds the classes of every folder; nothing is published from them.
 */
export const UNSCANNED_FOLDERS = [
  'examples',
  'skills',
  'sv-add',
  'mcp',
  'codemod',
  'compat',
  '.claude-plugin',
  '.cursor-plugin',
];

/** The folders whose classes dist/zabi-components.css keeps, as 9.1.0 had them. */
export const SCANNED_FOLDERS = ['src', 'tests', 'playwright', 'docs', 'scripts', 'create-theme', 'static', 'tokens', '.storybook', '.vscode'];

/** `@source not` lines for src/app.css, whose folder is one below the root. */
export function withUnscannedFolders(css) {
  const lines = UNSCANNED_FOLDERS.map((folder) => `@source not "../${folder}";`).join('\n');
  const importLine = /@import\s+["']tailwindcss["'];?[^\n]*\n/;
  if (!importLine.test(css)) throw new Error('build-css: src/app.css has no @import "tailwindcss" line to put the @source not lines after');
  return css.replace(importLine, (line) => `${line}${lines}\n`);
}
