/**
 * Example: a DevOps bot that uses Pincher to learn reflexes.
 *
 * The bot starts with zero reflexes. Each time you ask it to do
 * something, it either hits a learned reflex (<50ms) or compiles
 * a new one via the LLM and stores it for next time. A request that is
 * only similar to a learned one runs nothing until the user agrees.
 */
import { cloudSheet, type Pinch } from '../src/index.js';

async function main() {
  // 1. Build a cloud sheet with a fake LLM compiler
  //    (in real use, this would call z.ai / Kimi / DeepSeek)
  const sheet = await cloudSheet({
    name: 'devops-bot',
    compilerApi: async (pinch: Pinch) => ({
      intent: `devops: ${pinch.trigger}`,
      action: `
        if (pinch.context?.host) {
          return { ran: true, on: pinch.context.host, for: '${pinch.trigger}' };
        }
        return { ran: true, for: '${pinch.trigger}' };
      `,
    }),
  });

  console.log('═══ Pincher devops bot ═══\n');

  // 2. Ask for things. `sameThing` stands in for the user's answer when the bot
  //    offers a near match.
  const ask = async (trigger: string, sameThing = false) => {
    const pinch: Pinch = { trigger, context: { host: 'prod-01' } };
    console.log(`Ask: "${trigger}"`);
    let r = await sheet.engine.run(pinch);
    if (r.kind === 'confirm') {
      console.log(`  → confirm: did you mean "${r.reflex.trigger}"? ${sameThing ? 'yes' : 'no'}`);
      r = sameThing ? await sheet.engine.confirm(r.reflex, pinch) : await sheet.engine.reject(pinch);
    }
    console.log('  →', r.kind, '(' + r.latencyMs + 'ms)\n');
  };

  await ask('list running containers');             // unknown: compiled
  await ask('list running containers');             // the same words: hit
  await ask('show me running containers', true);    // similar, and meant: confirmed
  await ask('stop running containers');             // similar, not meant: compiled

  // 3. Stats
  console.log('Total reflexes in DB:', await sheet.engine.size());
}

main().catch(console.error);
