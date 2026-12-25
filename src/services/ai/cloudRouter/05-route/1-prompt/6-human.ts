/**
 * The human message of the router prompt: one labelled section per input,
 * each value written as JSON by formatHuman. The labels match the names the
 * system prompt's INPUT section explains.
 */
export const ROUTER_HUMAN = `today: {today}
app_language: {app_language}
selected_task_id: {selected_task_id}

tasks:
{tasks}

capture:
{capture}

conversation:
{conversation}

previous_capture:
{previous_capture}`;

export const ROUTER_VARIABLES = [
  'today',
  'app_language',
  'selected_task_id',
  'tasks',
  'capture',
  'conversation',
  'previous_capture',
] as const;
