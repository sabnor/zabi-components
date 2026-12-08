import path from 'node:path';

/**
 * Matcher for `server.watch.ignored` (chokidar accepts a function there).
 *
 * Other checkouts of this repo live under `<root>/.claude/worktrees`. The main
 * checkout must not watch them (their generated files reloaded every open
 * page), so it ignores everything under `<root>/.claude`. A checkout that is
 * itself inside a `.claude` folder has nothing of the kind below it, and a
 * blanket match on any `.claude` folder would catch its own files and switch
 * watching off, so it ignores nothing.
 *
 * A function, not a glob: a root path with `[`, `(` or `{` in it would be
 * read as glob syntax and stop matching.
 */
export function watchIgnored(root) {
  const resolved = path.resolve(root);
  if (resolved.split(path.sep).includes('.claude')) return () => false;
  const dir = path.join(resolved, '.claude');
  return (file) => file === dir || file.startsWith(dir + path.sep);
}
