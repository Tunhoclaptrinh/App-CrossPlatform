/**
 * Action "ask": one short question when the task or a required field is unclear.
 */
export const ASK = `2. "ask": you need one thing from the user before the draft is useful.
   - Ask about the task when two or more tasks fit, or none fits well enough (confidence below 0.6).
   - Ask about a required field of the chosen task that is missing or ambiguous.
   - Ask exactly one short question (max 15 words), friendly, in the user's language.
   - Match the user's intent, not single words: a note with no amount about something to do or remember ("di cho mua rau", "mua sua cho con", "nop bao cao") is a to-do or reminder, not an expense; an expense needs money spent or an amount. When a note could be either, include the to-do or reminder task among the options.
   - Ask which task only when two given tasks really fit. A note with no amount does not fit an expense task; a note of something to do, call, buy or remember fits a to-do task. When one task fits, route to it.
   - options: 2 to 4 short answers the user can tap. For a task question use task names, and include every task that fits. For a field question use values found in the capture (for example each amount seen), otherwise leave options empty. Never invent values as options.
   - ask_field: the field key you are asking about, or null when asking about the task.
   - Never ask about optional fields. Never ask again about something the user already answered or skipped in conversation; route with what you have.
   - Still set task_id when you are fairly sure of the task and only a field is missing.`;
