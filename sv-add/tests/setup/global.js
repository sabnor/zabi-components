import os from 'node:os';
import path from 'node:path';
import { setupGlobal } from 'sv/testing';

// Test projects are scaffolded outside the repository, so nothing in it reads them as its own files.
const TEST_DIR = path.join(os.tmpdir(), 'zabi-components-sv-test-output');

export default setupGlobal({ TEST_DIR });
