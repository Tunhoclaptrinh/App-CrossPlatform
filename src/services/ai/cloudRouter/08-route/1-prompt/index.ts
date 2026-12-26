import { ROLE } from './1-role';
import { ACTIONS } from './2-actions';
import { RULES } from './3-rules';
import { EXAMPLES } from './4-examples';
import { ROUTER_HUMAN, ROUTER_VARIABLES } from './5-human';
import { chatPromptTemplate } from '../../shared/template';

export { ROUTER_MODEL } from '../../shared/openai';
export const ROUTER_PROMPT_VERSION = '2026-12-26.2';

export const ROUTER_SYSTEM_PROMPT = [ROLE, ACTIONS, RULES, EXAMPLES].join('\n\n');

export const ROUTER_PROMPT = chatPromptTemplate({
  system: ROUTER_SYSTEM_PROMPT,
  human: ROUTER_HUMAN,
  variables: ROUTER_VARIABLES,
});
