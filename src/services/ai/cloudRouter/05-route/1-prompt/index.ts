/**
 * Prompt for the cloud intake router (GPT-4o mini).
 *
 * The router reads one capture and decides what happens next: which of the
 * user's tasks it belongs to (and therefore which n8n / Make connection gets
 * it), a single follow-up question, or a short reply when there is nothing to
 * capture. The model itself never sends anything: the app decides, and only
 * auto-sends a confident route after a 3-second delay the user can undo.
 *
 * Each section lives in its own file; this one joins them in a fixed order.
 * The per-call data goes into the human template (human.ts), never here.
 * Any change to the joined text must bump ROUTER_PROMPT_VERSION (a test pins a
 * hash of the text to the version).
 */
import { ACTIONS } from './2-actions';
import { CORRECTIONS } from './3-corrections';
import { EXAMPLES } from './5-examples';
import { ROLE } from './1-role';
import { ROUTER_HUMAN, ROUTER_VARIABLES } from './6-human';
import { RULES } from './4-rules';
import { chatPromptTemplate } from '../../shared/template';

export const ROUTER_MODEL = 'gpt-4o-mini';
export const ROUTER_PROMPT_VERSION = '2026-12-25.2';

export const ROUTER_SYSTEM_PROMPT = [ROLE, ACTIONS, CORRECTIONS, RULES, EXAMPLES].join('\n\n');

/** System rules plus the human template with {today}, {tasks}, {capture}… filled per call. */
export const ROUTER_PROMPT = chatPromptTemplate({
  system: ROUTER_SYSTEM_PROMPT,
  human: ROUTER_HUMAN,
  variables: ROUTER_VARIABLES,
});
