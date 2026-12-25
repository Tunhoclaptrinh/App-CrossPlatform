/**
 * Cloud router: everything AI for picking where a capture goes. Folders are
 * numbered in the order a message goes through them; README.md is the map.
 */
// 01 app: when to call (hook), the OpenAI key, "Check key"
export * from './01-app/useCloudRouter';
export * from './01-app/routerKey';
export * from './01-app/keyCheck';
// 02 input: the task list (with "when to use" text) and the chat history
export * from './02-input/tasks';
export * from './02-input/history';
// 03 graph: START → rewrite → route → END, with both LLM calls
export * from './03-graph';
// 04 rewrite: prompt, request, output schema of the rewrite step
export * from './04-rewrite';
// 05 route: prompt, request, output schema and validation of the router
export { ROUTER_MODEL, ROUTER_PROMPT, ROUTER_PROMPT_VERSION, ROUTER_SYSTEM_PROMPT } from './05-route/1-prompt';
export * from './05-route/2-request';
export * from './05-route/3-schema';
export * from './05-route/4-validate';
// shared: the HTTP path to OpenAI and the chat prompt template
export * from './shared/http';
export * from './shared/template';
