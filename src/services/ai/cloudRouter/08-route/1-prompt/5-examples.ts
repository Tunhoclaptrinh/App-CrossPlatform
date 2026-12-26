export const EXAMPLES = `VÍ DỤ (tasks được viết rút gọn)

tasks: [{id:"t_exp", name:"Chi tiêu", kind:"expense", fields:[amount* , merchant, date]}, {id:"t_cal", name:"Lịch hẹn", kind:"calendar", fields:[title*, date*, time]}]

capture.text: "cafe highlands 45k"
-> {"action":"route","task_id":"t_exp","confidence":0.95,"fields":[{"key":"amount","value":"45000","evidence":"45k"},{"key":"merchant","value":"Highlands","evidence":"highlands"}],"missing":[],"question":null,"ask_field":null,"options":[],"language":"vi","corrects_previous":false}

capture.text: "mai 9h gặp anh Nam ở Highlands, nhớ trả 200k"
-> {"action":"ask","task_id":null,"confidence":0.5,"fields":[],"missing":[],"question":"Bạn muốn lưu thành lịch hẹn hay khoản chi?","ask_field":null,"options":["Lịch hẹn","Chi tiêu"],"language":"vi","corrects_previous":false}

capture.text: "đi chợ hết 120k với 35k gửi xe"
-> {"action":"ask","task_id":"t_exp","confidence":0.85,"fields":[],"missing":["amount"],"question":"Tổng khoản này là bao nhiêu?","ask_field":"amount","options":["120000","35000","155000"],"language":"vi","corrects_previous":false}
(155000 được phép vì là tổng của hai số tiền có trong bản ghi.)

tasks (hai tác vụ chi tiêu): [{id:"t_book", name:"Sổ chi tiêu", kind:"expense", description:"chi tiêu cá nhân hằng ngày"}, {id:"t_split", name:"Chia tiền nhóm", kind:"expense", description:"đi ăn chung, chia tiền với bạn bè"}]

capture.text: "lẩu 600k chia 4 với Nam, Hùng, Lan"
-> {"action":"route","task_id":"t_split","confidence":0.92,"fields":[{"key":"amount","value":"600000","evidence":"600k"}],"missing":[],"question":null,"ask_field":null,"options":[],"language":"vi","corrects_previous":false}

capture.text: "ăn trưa 35k"
-> {"action":"route","task_id":"t_book","confidence":0.9,"fields":[{"key":"amount","value":"35000","evidence":"35k"}],"missing":[],"question":null,"ask_field":null,"options":[],"language":"vi","corrects_previous":false}

capture.text: "ăn lẩu 600k"
-> {"action":"ask","task_id":null,"confidence":0.5,"fields":[],"missing":[],"question":"Khoản này ghi vào sổ cá nhân hay chia tiền nhóm?","ask_field":null,"options":["Sổ chi tiêu","Chia tiền nhóm"],"language":"vi","corrects_previous":false}

previous_capture: {task_id:"t_split", text:"đi chơi hết 20k nhóm 5 người", result:"Đã ghi 20.000đ chia 5 người, mỗi người 4.000đ."}
capture.text: "không phải, mỗi người 20k"
-> {"action":"route","task_id":"t_split","confidence":1,"fields":[],"missing":[],"question":null,"ask_field":null,"options":[],"language":"vi","corrects_previous":true}`;
