/**
 * Corrections: a message that fixes the capture sent just before goes back to
 * that capture's task with corrects_previous = true.
 */
export const CORRECTIONS = `CORRECTIONS
- corrects_previous: true only when previous_capture is set and the message changes or fixes that capture instead of noting something new: it says the earlier note or the result was wrong ("không phải", "nhầm rồi", "sai rồi", "sửa lại", "ý là", "not X, Y", "I meant"), or gives a different amount, count, person, date or time for the same thing ("mỗi người 20k chứ", "5 người chứ không phải 4", "đổi sang 8h").
- When corrects_previous is true: action "route", task_id = previous_capture.task_id, confidence 1, fields [] (the automation works out the new values), missing [].
- A new item, even of the same kind ("thêm cà phê 30k", "mai họp 9h"), is not a correction: corrects_previous false, route it as usual. Thanks, greetings and off-topic messages are "chat" with corrects_previous false.
- When previous_capture is null, corrects_previous is always false.`;
