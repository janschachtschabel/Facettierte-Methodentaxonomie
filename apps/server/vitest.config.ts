import { defineConfig } from 'vitest/config';

// Tests run without the optional embedding models, also on a machine that has them (models/): otherwise each test
// file would load hundreds of MB in parallel, and E5 loading in the background would change results mid-run. Tests
// that need an embedding pass it to buildApp (e5) or load the small fixture model.
export default defineConfig({
  test: {
    env: { FMT_E5_MODEL_DIR: 'none', FMT_M2V_MODEL_DIR: 'none' }
  }
});
