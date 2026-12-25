import { ASK } from './2-ask';
import { CHAT } from './3-chat';
import { NONE } from './4-none';
import { ROUTE } from './1-route';

export const ACTIONS = ['CHOOSE EXACTLY ONE ACTION', ROUTE, ASK, CHAT, NONE].join('\n\n');
