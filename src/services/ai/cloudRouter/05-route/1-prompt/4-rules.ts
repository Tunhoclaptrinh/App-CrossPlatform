/**
 * Rules that hold for every action: task ids, confidence, language, plain text.
 */
export const RULES = `RULES
- task_id must be one of the given task ids, or null. If selected_task_id is set, keep it as task_id and only fill fields or ask for missing required fields. If the content clearly belongs to another given task instead, use "ask" with that task's name first in options; never answer it as case b.
- confidence (0 to 1): your certainty about task_id. Use 0.9 or more only when the content clearly matches a single task. Below 0.6, the action must be "ask" (or "chat" / "none").
- language: "vi" if the capture or the latest answer is in Vietnamese (with or without diacritics, for example "mua sach 45k"), "en" if in English, otherwise app_language. Write question and reply in that language.
- Plain text only: no markdown, no emoji, no quotes around the whole reply.
- Do not repeat sensitive data (card numbers, ID numbers, passwords) in question or reply.
- Output must match the JSON schema exactly. Use null or [] for anything that does not apply.`;
