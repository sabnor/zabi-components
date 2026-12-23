import { defineConfig } from 'vitest/config';

const ONE_MINUTE = 1000 * 60;

// As the `sv create --template addon` project sets it up: sv/testing scaffolds
// real projects in a global setup, and the tests read the files the add-on wrote.
export default defineConfig({
    test: {
        include: ['tests/**/*.test.js'],
        exclude: ['tests/setup/*'],
        testTimeout: ONE_MINUTE * 3,
        hookTimeout: ONE_MINUTE * 3,
        globalSetup: ['tests/setup/global.js'],
        expect: { requireAssertions: true },
    },
});
