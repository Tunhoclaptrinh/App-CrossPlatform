import { ACTIONS } from './2-actions';
import { CORRECTIONS } from './3-corrections';
import { EXAMPLES } from './5-examples';
import { ROLE } from './1-role';
import { ROUTER_HUMAN, ROUTER_VARIABLES } from './6-human';
import { RULES } from './4-rules';
import { chatPromptTemplate } from '../../shared/template';

export { ROUTER_MODEL } from '../../shared/openai';
export const ROUTER_PROMPT_VERSION = '2026-12-25.2';

export const ROUTER_SYSTEM_PROMPT = [ROLE, ACTIONS, CORRECTIONS, RULES, EXAMPLES].join('\n\n');

export const ROUTER_PROMPT = chatPromptTemplate({
  system: ROUTER_SYSTEM_PROMPT,
  human: ROUTER_HUMAN,
  variables: ROUTER_VARIABLES,
});
