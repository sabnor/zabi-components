#!/usr/bin/env node
/**
 * Stops a publish from a working tree that differs from its commit.
 *
 * `npm publish` packs whatever is on disk. A file that is modified, staged or
 * untracked can end up in the tarball, or change what `build:lib` writes to
 * dist, without being in the commit the release is tagged at. `prepublishOnly`
 * runs this first, and again after the gates: a build or a test that rewrites
 * a tracked file (a generated token file that was out of date, a refreshed
 * snapshot) is caught then.
 *
 * Ignored files do not count: dist and node_modules are ignored.
 */
import { spawnSync } from 'node:child_process';

const status = spawnSync('git', ['status', '--porcelain'], { encoding: 'utf8' });

if (status.error || status.status !== 0) {
    process.stderr.write(
        `check-clean-tree: could not ask git about the working tree.\n${status.error?.message ?? status.stderr}\n` +
            'Publish from a git checkout of the repository, so the release is a commit.\n',
    );
    process.exit(1);
}

const changed = status.stdout.split('\n').filter(Boolean);
if (changed.length > 0) {
    const shown = changed.slice(0, 20).map((line) => `  ${line}`).join('\n');
    const more = changed.length > 20 ? `\n  … and ${changed.length - 20} more` : '';
    process.stderr.write(
        `check-clean-tree: the working tree has ${changed.length} change${changed.length === 1 ? '' : 's'} that are not in a commit:\n` +
            `${shown}${more}\n` +
            'Commit them or remove them, then publish. What is published has to be what is tagged.\n',
    );
    process.exit(1);
}
