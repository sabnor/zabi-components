import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

// @ts-expect-error a build script, in plain JavaScript
import { SYNCED_FILES, versionProblems } from "../scripts/sync-versions.js";

/**
 * scripts/sync-versions.js writes the version of package.json into the files
 * that state it too, and the `version` script of package.json runs it, so
 * `npm version` changes them in the same step and its commit and tag carry
 * them (RELEASING.md § 2). Tried here in a copy: a git repository of its own
 * with the script, the files and a package.json that has the same `version`
 * script as the real one.
 */

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const script = path.join(root, "scripts", "sync-versions.js");

const made: string[] = [];
afterEach(() => {
    for (const dir of made.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const env = {
    ...process.env,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
    GIT_CONFIG_GLOBAL: os.devNull,
    GIT_CONFIG_SYSTEM: os.devNull,
};
const run = (cwd: string, command: string, args: string[]) => {
    const result = spawnSync(command, args, { cwd, env, encoding: "utf8" });
    return { status: result.status, out: `${result.stdout}${result.stderr}` };
};
const git = (cwd: string, ...args: string[]) => {
    const result = run(cwd, "git", args);
    expect(result.status, `git ${args.join(" ")}\n${result.out}`).toBe(0);
    return result.out.trim();
};

/** A repository with the script and the synced files at `version`, all committed. */
function copy(version = "10.0.0", withGit = true) {
    const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "zabi-sync-versions-")));
    made.push(dir);
    fs.mkdirSync(path.join(dir, "scripts"));
    fs.copyFileSync(script, path.join(dir, "scripts", "sync-versions.js"));
    fs.writeFileSync(
        path.join(dir, "package.json"),
        `${JSON.stringify({ name: "copy", version, type: "module", scripts: { version: manifest.scripts.version } }, null, 2)}\n`,
    );
    for (const file of SYNCED_FILES as string[]) {
        fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
        fs.writeFileSync(path.join(dir, file), fs.readFileSync(path.join(root, file), "utf8").replace(/("version":\s*")[^"]*(")/, `$1${version}$2`));
    }
    if (withGit) {
        git(dir, "init", "-q", "-b", "main");
        git(dir, "add", "-A");
        git(dir, "commit", "-q", "-m", "start");
    }
    return dir;
}
const versionIn = (dir: string, file: string) => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")).version;

describe("scripts/sync-versions.js", () => {
    it("lists the two plugin manifests, and the repository's own are in step", () => {
        expect(SYNCED_FILES).toEqual([".claude-plugin/plugin.json", ".cursor-plugin/plugin.json"]);
        expect(versionProblems(root)).toEqual([]);
        expect(run(root, process.execPath, [script, "--check"]).status).toBe(0);
    });

    it("the version script of package.json runs it and stages what it wrote", () => {
        expect(manifest.scripts.version).toBe("node scripts/sync-versions.js --stage");
        for (const gone of ["scripts/sync-plugin-versions.js", "scripts/sync-server-json.js"]) {
            expect(fs.existsSync(path.join(root, gone)), gone).toBe(false);
        }
    });

    it("--check says which file is behind and exits 1, and changes nothing", () => {
        const dir = copy("10.0.0");
        fs.writeFileSync(path.join(dir, "package.json"), fs.readFileSync(path.join(dir, "package.json"), "utf8").replace("10.0.0", "10.1.0"));
        const before = SYNCED_FILES.map((file: string) => fs.readFileSync(path.join(dir, file), "utf8"));
        const check = run(dir, process.execPath, ["scripts/sync-versions.js", "--check"]);
        expect(check.status).toBe(1);
        for (const file of SYNCED_FILES as string[]) expect(check.out).toContain(`${file} states 10.0.0, package.json is 10.1.0`);
        expect(SYNCED_FILES.map((file: string) => fs.readFileSync(path.join(dir, file), "utf8"))).toEqual(before);
    });

    it("without a flag it writes the version and keeps the rest of each file as it was", () => {
        const dir = copy("10.0.0");
        fs.writeFileSync(path.join(dir, "package.json"), fs.readFileSync(path.join(dir, "package.json"), "utf8").replace("10.0.0", "10.1.0-rc.0"));
        const before = SYNCED_FILES.map((file: string) => fs.readFileSync(path.join(dir, file), "utf8"));
        expect(run(dir, process.execPath, ["scripts/sync-versions.js"]).status).toBe(0);
        (SYNCED_FILES as string[]).forEach((file, index) => {
            expect(fs.readFileSync(path.join(dir, file), "utf8")).toBe(before[index].replace('"version": "10.0.0"', '"version": "10.1.0-rc.0"'));
        });
        // Nothing is staged without --stage.
        expect(git(dir, "diff", "--cached", "--name-only")).toBe("");
        expect(run(dir, process.execPath, ["scripts/sync-versions.js", "--check"]).status).toBe(0);
    });

    it("--stage without a git to run says that git was not found, not that the folder is no repository", () => {
        const dir = copy("10.0.0");
        fs.writeFileSync(path.join(dir, "package.json"), fs.readFileSync(path.join(dir, "package.json"), "utf8").replace("10.0.0", "10.2.0"));
        // A PATH with nothing on it: the folder is a repository, and there is no git to ask.
        const nothing = fs.mkdtempSync(path.join(os.tmpdir(), "zabi-no-git-"));
        made.push(nothing);
        const result = spawnSync(process.execPath, ["scripts/sync-versions.js", "--stage"], { cwd: dir, env: { ...env, PATH: nothing, Path: nothing }, encoding: "utf8" });
        expect(result.stderr).toContain("sync-versions: git was not found on the PATH, so the files are written and not staged.");
        expect(result.stderr).not.toContain("not a git repository");
        // As for a folder that is no repository: the files are written, and the script does not fail.
        expect(result.status).toBe(0);
        for (const file of SYNCED_FILES as string[]) expect(versionIn(dir, file)).toBe("10.2.0");
        expect(git(dir, "diff", "--cached", "--name-only")).toBe("");
    });

    it("--stage in a folder that is no repository still says so", () => {
        const dir = copy("10.0.0", false);
        fs.writeFileSync(path.join(dir, "package.json"), fs.readFileSync(path.join(dir, "package.json"), "utf8").replace("10.0.0", "10.2.0"));
        const result = spawnSync(process.execPath, ["scripts/sync-versions.js", "--stage"], { cwd: dir, env, encoding: "utf8" });
        expect(result.stderr).toContain("sync-versions: this folder is not a git repository, so the files are written and not staged.");
        expect(result.status).toBe(0);
        for (const file of SYNCED_FILES as string[]) expect(versionIn(dir, file)).toBe("10.2.0");
    });

    it("a file with no version to set stops it with exit 1", () => {
        const dir = copy("10.0.0");
        fs.writeFileSync(path.join(dir, ".cursor-plugin/plugin.json"), '{ "name": "zabi-components" }\n');
        const result = run(dir, process.execPath, ["scripts/sync-versions.js"]);
        expect(result.status).toBe(1);
        expect(result.out).toContain('.cursor-plugin/plugin.json has no "version"');
    });

    it("npm version: the commit and the tag carry the synced files, and the tree is clean", () => {
        const dir = copy("10.0.0");
        const bump = run(dir, "npm", ["version", "minor"]);
        expect(bump.status, bump.out).toBe(0);
        for (const file of SYNCED_FILES as string[]) expect(versionIn(dir, file), file).toBe("10.1.0");
        expect(git(dir, "status", "--porcelain")).toBe("");
        const inCommit = git(dir, "show", "--name-only", "--format=", "HEAD").split("\n").sort();
        expect(inCommit).toEqual([...SYNCED_FILES, "package.json"].sort());
        expect(git(dir, "rev-parse", "v10.1.0^{commit}")).toBe(git(dir, "rev-parse", "HEAD"));
        expect(git(dir, "show", `v10.1.0:${SYNCED_FILES[0]}`)).toContain('"version": "10.1.0"');
    });

    it("npm version --no-git-tag-version: the files are written and staged, and nothing is committed", () => {
        const dir = copy("10.0.0");
        const head = git(dir, "rev-parse", "HEAD");
        const bump = run(dir, "npm", ["version", "10.0.1", "--no-git-tag-version"]);
        expect(bump.status, bump.out).toBe(0);
        for (const file of SYNCED_FILES as string[]) expect(versionIn(dir, file), file).toBe("10.0.1");
        expect(git(dir, "rev-parse", "HEAD")).toBe(head);
        expect(git(dir, "diff", "--cached", "--name-only").split("\n").sort()).toEqual([...SYNCED_FILES].sort());
        expect(git(dir, "tag", "--list")).toBe("");
    });

    it("--stage outside a git repository writes the files and says that nothing was staged", () => {
        const dir = copy("10.0.0", false);
        fs.writeFileSync(path.join(dir, "package.json"), fs.readFileSync(path.join(dir, "package.json"), "utf8").replace("10.0.0", "10.2.0"));
        const result = spawnSync(process.execPath, ["scripts/sync-versions.js", "--stage"], { cwd: dir, env: { ...env, GIT_CEILING_DIRECTORIES: path.dirname(dir) }, encoding: "utf8" });
        expect(result.status, result.stderr).toBe(0);
        for (const file of SYNCED_FILES as string[]) expect(versionIn(dir, file), file).toBe("10.2.0");
        expect(result.stderr).toContain("not staged");
    });
});
