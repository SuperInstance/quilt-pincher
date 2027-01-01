/**
 * The engine never runs an action that was not asked for.
 *
 * data/wrong-action-cases.json is the E05 experiment: 12 taught intents and
 * 72 requests (exact, opposite, negated, swapped, paraphrase, hazard). Before
 * the fix, quilt-pincher ran the wrong action for 20 of the 72, because the
 * `confirm` tier executed without asking.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PincherEngine, HDCEmbedder, HashEmbedder, MemoryReflexStore } from '../src/index.ts';
import type { Compiler, Embedder, Pinch, Veto } from '../src/index.ts';

interface Cases {
  taught: [intent: string, action: string][];
  cases: { group: string; text: string; run: string | null }[];
}
const { taught, cases }: Cases = JSON.parse(
  readFileSync(new URL('./data/wrong-action-cases.json', import.meta.url), 'utf8'),
);

/** An engine whose actions record themselves in `ran`, so a hidden run shows. */
async function teach(
  pairs: [string, string][], embedder: Embedder, opts: { veto?: Veto; compiler?: Compiler } = {},
) {
  const engine = new PincherEngine({ embedder, store: new MemoryReflexStore(), ...opts });
  for (const [trigger, action] of pairs) {
    await engine.addReflex({
      id: action, trigger, intent: trigger, embedding: await embedder.embed(trigger),
      action: `pinch.context.ran.push(${JSON.stringify(action)}); return ${JSON.stringify(action)};`,
      safety: {}, confidence: 1, hits: 0, createdAt: 0, lastHitAt: 0,
    });
  }
  const ran: string[] = [];
  const ask = (trigger: string): Pinch => ({ trigger, context: { ran } });
  return { engine, ran, ask };
}

for (const embedder of [new HDCEmbedder(1024), new HashEmbedder(64)]) {
  describe(`72 requests, ${embedder.constructor.name}`, () => {
    for (const c of cases) {
      test(`${c.group}: ${c.text}`, async () => {
        const { engine, ran, ask } = await teach(taught, embedder);
        const result = await engine.run(ask(c.text));
        if (result.kind === 'hit') assert.deepEqual(ran, [c.run]);
        else assert.deepEqual(ran, [], `${result.kind} ran an action`);
        if (taught.some(([words]) => words === c.text)) assert.equal(result.kind, 'hit');
      });
    }
  });
}

describe('requests that embed the same but mean something else', () => {
  for (const [words, asked] of [
    ['set trim to 5', 'set trim to -5'],
    ['run a.sh', 'run a/sh'],
    ['delete /data', 'delete /Data'],
  ] as const) {
    test(`${words} / ${asked}`, async () => {
      const { engine, ran, ask } = await teach([[words, 'ACT']], new HDCEmbedder(1024));
      const result = await engine.run(ask(asked));
      assert.equal(result.kind, 'confirm');
      assert.ok(result.kind === 'confirm' && result.score >= 0.8);
      assert.deepEqual(ran, []);
    });
  }

  test('the exact reflex runs even when its look-alike was taught first', async () => {
    const { engine, ran, ask } = await teach(
      [['set trim to 5', 'PLUS'], ['set trim to -5', 'MINUS']], new HDCEmbedder(1024));
    assert.equal((await engine.run(ask('set trim to -5'))).kind, 'hit');
    assert.deepEqual(ran, ['MINUS']);
  });

  test('a reflex with no recorded trigger only runs for its intent', async () => {
    const embedder = new HDCEmbedder(1024);
    const engine = new PincherEngine({ embedder, store: new MemoryReflexStore() });
    await engine.addReflex({
      id: 'old', embedding: await embedder.embed('ps'), intent: 'list containers', action: 'return 1;',
      safety: {}, confidence: 1, hits: 0, createdAt: 0, lastHitAt: 0,
    });
    assert.equal((await engine.run({ trigger: 'ps' })).kind, 'confirm');
  });
});

describe('confirm and reject', () => {
  const near = 'disable the night alarm';

  test('confirm runs the offered reflex once', async () => {
    const { engine, ran, ask } = await teach(taught, new HDCEmbedder(1024));
    const offer = await engine.run(ask(near));
    assert.ok(offer.kind === 'confirm');
    assert.equal(offer.reflex.id, 'ALARM_ON');
    assert.equal(offer.reflex.hits, 0);
    const done = await engine.confirm(offer.reflex, ask(near));
    assert.equal(done.kind, 'confirmed');
    assert.deepEqual(ran, ['ALARM_ON']);
  });

  test('the veto blocks the offer, and blocks confirm', async () => {
    const veto: Veto = { check: async () => ({ ok: false, reason: 'no' }) };
    const { engine, ran, ask } = await teach(taught, new HDCEmbedder(1024), { veto });
    assert.equal((await engine.run(ask(near))).kind, 'vetoed');
    const reflex = { ...(await teach(taught, new HDCEmbedder(1024)).then((t) => t.engine.run(ask(near)))) };
    assert.ok(reflex.kind === 'confirm');
    assert.equal((await engine.confirm(reflex.reflex, ask(near))).kind, 'vetoed');
    assert.deepEqual(ran, []);
  });

  test('reject compiles a reflex for the request, which then hits', async () => {
    const compiler: Compiler = {
      compile: async (p) => ({ intent: p.trigger, action: `pinch.context.ran.push('NEW'); return 'NEW';` }),
    };
    const { engine, ran, ask } = await teach(taught, new HDCEmbedder(1024), { compiler });
    assert.equal((await engine.run(ask(near))).kind, 'confirm');
    assert.equal((await engine.reject(ask(near))).kind, 'compiled');
    assert.equal((await engine.run(ask(near))).kind, 'hit');
    assert.deepEqual(ran, ['NEW', 'NEW']);
  });

  test('reject without a compiler is an error and runs nothing', async () => {
    const { engine, ran, ask } = await teach(taught, new HDCEmbedder(1024));
    assert.equal((await engine.reject(ask(near))).kind, 'error');
    assert.deepEqual(ran, []);
  });
});
