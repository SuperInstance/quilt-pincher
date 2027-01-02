/**
 * @superinstance/quilt-pincher — main entry
 *
 * A reflex engine built entirely from Quilt cells. The engine is
 * a Quilt sheet that runs on cloud, workstation, and ESP32.
 *
 * The same code path:
 *   1. embeds the trigger
 *   2. matches against the reflex database
 *   3. executes an exact match, offers a near one, or compiles a new reflex
 *   4. vetoes unsafe execution
 *   5. persists the reflex for next time
 *
 * All five steps are Quilt cells. The whole engine is federable,
 * subscribable, and auditable.
 */

// Core types
export type {
  Pinch, PinchResult, PincherConfig, Reflex, Embedder, ReflexStore,
  Compiler, Veto, SafetyHints, NailBundle,
} from './core/types.js';

// Core engine
export { PincherEngine, HashEmbedder, DefaultVeto } from './core/engine.js';

// Adapters
export { MemoryReflexStore } from './adapters/memory-store.js';
export { loadZeroclawSpecs, parseZeroclawSpec } from './adapters/zeroclaw-spec.js';
export type { ZeroclawSpec } from './adapters/zeroclaw-spec.js';
export { CloudflareAIEmbedder, OfflineEmbedder, QuiltAIEmbedder } from './adapters/embedding-adapter.js';

// HDC / ExoJ binding layer (FB1 — fleet-seeds lode 2026-10-03 §4)
export {
  randomHV, bind, unbind, bundle, permute, permuteInverse, cosine, seedHash,
} from './hdc/hypervector.js';
export type { Hyper } from './hdc/hypervector.js';
export { HDCEmbedder } from './hdc/hdc-embedder.js';
export {
  encodeField, condition, conditionEmbedding, levelHV,
  ROLES, LEVELS, ZERO_FIELD,
} from './hdc/exoj-field.js';
export type { ExoJFieldState } from './hdc/exoj-field.js';

// Quilt sheet (the engine as cells)
export { PincherSheet, runPinch } from './cells/sheet.js';
export type { PincherSheetConfig, PincherCell } from './cells/sheet.js';

// Platform adapters
export { cloudSheet } from './platforms/cloud.js';
export { workstationSheet, SqliteReflexStore } from './platforms/workstation.js';
export { esp32Sheet, buildNail, ESP32Engine } from './platforms/esp32.js';
export type { EmbeddedNail } from './platforms/esp32.js';
