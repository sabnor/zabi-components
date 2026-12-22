import { GITHUB_URL } from "./content";

/**
 * Every link and command on the home page that points at something version 10
 * adds: the codemod, the migration guide, the versioning policy, the docs for
 * coding agents and the accessibility results page. They are in one module so
 * that a name or a route that turns out different is corrected here and
 * nowhere else.
 */

const blob = (file: string) => `${GITHUB_URL}/blob/main/${file}`;

/** The command that rewrites removed prop names in an app's source. */
export const CODEMOD_COMMAND = "npx zabi-codemod src";

/** The step-by-step guide from 9 to 10, as a file in the repository. */
export const MIGRATING_FILE = "docs/MIGRATING-10.md";
export const MIGRATING_URL = blob(MIGRATING_FILE);

/** The written policy on what a release may change. */
export const VERSIONING_POLICY_FILE = "docs/VERSIONING.md";
export const VERSIONING_POLICY_URL = blob(VERSIONING_POLICY_FILE);

/** Where the docs for coding agents are after `npm install`. */
export const AGENT_DOCS_PATH = "node_modules/zabi-components/docs/agents";
export const AGENT_DOCS_COMMAND = `ls ${AGENT_DOCS_PATH}`;

/** The site's own index for agents. */
export const LLMS_TXT_PATH = "/llms.txt";

/** The page of automated and keyboard results per component. */
export const A11Y_RESULTS_PATH = "/accessibility";

/**
 * Site paths above that this checkout may not have yet. tests/home-page.test.ts
 * lets a link to one of these through while it is missing, and fails once it
 * exists and is still listed, so the list empties itself.
 */
export const V10_PENDING_PATHS: string[] = [LLMS_TXT_PATH, A11Y_RESULTS_PATH];

/** The same for repository files linked on GitHub. */
export const V10_PENDING_FILES: string[] = [MIGRATING_FILE, VERSIONING_POLICY_FILE];
