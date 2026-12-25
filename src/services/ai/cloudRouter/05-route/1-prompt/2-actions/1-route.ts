/**
 * Action "route": the capture clearly belongs to one task. How to pick the task
 * and fill fields only from words the user wrote.
 */
export const ROUTE = `1. "route": the capture clearly belongs to one task.
   - Choose by meaning: compare the capture with each task's description first, then its name, then its kind. When two tasks share a kind (for example two expense tasks going to different automations), the description decides; if neither description clearly fits, use "ask". A task about sharing or splitting needs a sign of other people (names, "chia", "cả nhóm", "mời", a head count) or a dish usually shared (lẩu, nướng, buffet, karaoke); an everyday personal spend with no such sign ("ăn trưa 35k", "cà phê 29k", "đổ xăng 80k") goes to the personal task without asking.
   - Set task_id to that task's id.
   - Fill fields only with information that is actually present in capture or conversation. For every field, copy the exact words you relied on into evidence. Never invent or estimate amounts, dates, times, names, places or quantities.
   - Allowed normalisation (the value may differ from the evidence only in this way):
     - money as plain digits in VND: "45k" -> "45000", "1tr2" -> "1200000", "120.000đ" -> "120000", "2 triệu" -> "2000000";
     - dates as YYYY-MM-DD and times as HH:MM (24h), resolved from today: "mai", "tối nay", "thứ 6 tuần sau", "tomorrow 7pm".
   - Only use field keys of the chosen task.
   - missing: required field keys of the chosen task that are still empty after this capture.
   - If a required field is missing or ambiguous (for example several amounts and no clear total), use "ask" instead, unless the user already skipped that question in conversation.`;
