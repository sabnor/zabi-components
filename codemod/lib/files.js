import fs from 'node:fs';
import path from 'node:path';

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', 'coverage', 'storybook-static']);
const EXTENSIONS = ['.svelte', '.ts', '.js', '.mts', '.mjs', '.css'];

const wanted = (file) => EXTENSIONS.some((extension) => file.endsWith(extension)) && !/\.d\.[cm]?ts$/.test(file);

/**
 * Every file under `targets` the codemod reads, sorted. A directory whose
 * name starts with a dot (.git, .svelte-kit) is skipped, as are node_modules
 * and build output. A file named directly is always read.
 * @param {string[]} targets
 */
export function collectFiles(targets) {
    const found = new Set();
    const visit = (directory) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            const full = path.join(directory, entry.name);
            if (entry.isDirectory()) {
                if (!entry.name.startsWith('.') && !SKIPPED_DIRECTORIES.has(entry.name)) visit(full);
            } else if (entry.isFile() && wanted(entry.name)) {
                found.add(full);
            }
        }
    };
    for (const target of targets) {
        const stat = fs.statSync(target);
        if (stat.isDirectory()) visit(target);
        else found.add(target);
    }
    return [...found].sort();
}
