/* English source strings and explicit Traditional / Simplified Chinese translations. */
(function () {
  'use strict';
  const messages = {
    'Booking status': ['預約狀態', '预约状态'],
    'No bookings match this status.': ['此狀態暫無預約。', '此状态暂无预约。'],
    'Login': ['登入', '登录'],
    'Register': ['註冊', '注册'],
    'Create customer account': ['建立客戶帳戶', '创建客户账户'],
    'One account portal for customers, staff and administrators.': ['客戶、職員及管理員使用同一登入入口。', '客户、员工及管理员使用同一登录入口。'],
    'Customer registration only. Staff and admin accounts are provided by the service.': ['只開放客戶註冊。職員及管理員帳戶由服務單位提供。', '仅开放客户注册。员工及管理员账户由服务单位提供。'],
    'Name': ['姓名', '姓名'], 'Email': ['電郵', '邮箱'], 'Student ID': ['學生編號', '学号'],
    'Password': ['密碼', '密码'], 'Confirm password': ['確認密碼', '确认密码'],
    'At least 8 characters.': ['至少 8 個字元。', '至少 8 个字符。'],
    'New customer?': ['新客戶？', '新客户？'], 'Already have an account?': ['已有帳戶？', '已有账户？'],
    'Demo accounts': ['示範帳戶', '演示账户'],
    'Demo password: Demo1234!': ['示範密碼：Demo1234!', '演示密码：Demo1234!'],
    'Browser-only prototype. Use a demo password; account data stays in this browser.': ['此為前端原型。請使用示範密碼；帳戶資料只儲存在此瀏覽器。', '此为前端原型。请使用演示密码；账户数据仅保存在此浏览器。'],
    'Customer': ['客戶', '客户'], 'Staff': ['職員', '员工'], 'Admin': ['管理員', '管理员'],
    'auth.invalid': ['電郵或密碼不正確。', '邮箱或密码不正确。', 'Incorrect email or password.'],
    'auth.locked': ['此帳戶因連續登入失敗已鎖定 15 分鐘。', '此账户因连续登录失败已锁定 15 分钟。', 'This account is locked for 15 minutes after repeated failed sign-in attempts.'],
    'auth.required': ['請填寫姓名、有效電郵及學生編號。', '请填写姓名、有效邮箱及学号。', 'Enter your name, a valid email and student ID.'],
    'auth.duplicate': ['此電郵已註冊，請登入。', '此邮箱已注册，请登录。', 'This email is already registered. Please sign in.'],
    'auth.studentDuplicate': ['此學生編號已註冊。', '此学号已注册。', 'This student ID is already registered.'],
    'auth.created': ['註冊成功，請使用新帳戶登入。', '注册成功，请使用新账户登录。', 'Account created. Sign in with your new account.'],
    'auth.signIn': ['請先登入。', '请先登录。', 'Please sign in first.'],
    'auth.unavailable': ['瀏覽器儲存空間或加密功能不可用。請允許網站儲存資料，並以 localhost 或 HTTPS 開啟。', '浏览器存储或加密功能不可用。请允许网站保存数据，并通过 localhost 或 HTTPS 打开。', 'Browser storage or cryptography is unavailable. Allow site storage and open via localhost or HTTPS.'],
    'otp.invalid': ['驗證碼不正確，請重新輸入。', '验证码不正确，请重新输入。', 'The verification code is incorrect.'],
    'otp.expired': ['驗證碼已超過 10 分鐘，請重新發送。', '验证码已超过 10 分钟，请重新发送。', 'The verification code expired after 10 minutes. Request a new code.'],
    'otp.wait': ['請等待 180 秒後再重新發送。', '请等待 180 秒后再重新发送。', 'Wait 180 seconds before requesting another code.'],
    'otp.restart': ['請重新提交註冊資料以取得驗證碼。', '请重新提交注册资料以获取验证码。', 'Submit the registration form again to request a code.'],
    'password.short': ['新密碼至少需要 8 個字元。', '新密码至少需要 8 个字符。', 'Use a password with at least 8 characters.'],
    'password.mismatch': ['兩次輸入的新密碼不一致。', '两次输入的新密码不一致。', 'The passwords do not match.'],
    'password.oldIncorrect': ['舊密碼不正確。', '旧密码不正确。', 'The current password is incorrect.'],
    'password.same': ['新密碼不能與舊密碼相同。', '新密码不能与旧密码相同。', 'Choose a different password from your current password.'],
    'password.changed': ['密碼已更新，下次登入請使用新密碼。', '密码已更新，下次登录请使用新密码。', 'Password updated. Use your new password the next time you sign in.'],
    'Working…': ['處理中…', '处理中…'],
    'Verify your email': ['驗證電郵', '验证邮箱'], 'Verification code': ['驗證碼', '验证码'],
    'The code expires after 10 minutes.': ['驗證碼將於 10 分鐘後失效。', '验证码将在 10 分钟后失效。'],
    'Verify and Register': ['驗證並註冊', '验证并注册'], 'Resend code': ['重新發送驗證碼', '重新发送验证码'], 'Resend code in': ['可重新發送：', '可重新发送：'],
    'Menu': ['選單', '菜单'], 'Settings': ['設定', '设置'], 'Home': ['首頁', '首页'],
    'Book Pickup': ['預約取件', '预约取件'], 'QR Code Display': ['顯示取件二維碼', '显示取件二维码'],
    'Pickup History': ['取件紀錄', '取件记录'], 'Feedback': ['意見回饋', '意见反馈'],
    'Logout': ['登出', '退出登录'], 'Change Password': ['修改密碼', '修改密码'],
    'Current password': ['舊密碼', '旧密码'], 'New password': ['新密碼', '新密码'],
    'Confirm new password': ['確認新密碼', '确认新密码'], 'Save Password': ['儲存密碼', '保存密码'],
    'Save': ['儲存', '保存'], 'Cancel': ['取消', '取消'],
    'Language': ['語言', '语言'], 'Language Selection': ['語言選擇', '语言选择'],
    'Choose your language:': ['請選擇語言：', '请选择语言：'], 'MU88 Parcel Service': ['MU88 包裹服務', 'MU88 包裹服务'],
    'Account Information': ['帳戶資料', '账户信息'], 'Student ID:': ['學生編號：', '学号：'],
    'Email:': ['電郵：', '邮箱：'], 'Name:': ['姓名：', '姓名：'], 'Phone:': ['電話：', '电话：'], 'Language:': ['語言：', '语言：'],
    'Welcome back,': ['歡迎回來，', '欢迎回来，'], 'Welcome back, Student': ['歡迎回來，同學', '欢迎回来，同学'],
    'Your Parcel Dashboard': ['你的包裹總覽', '你的包裹总览'], 'My Parcels Overview': ['我的包裹概覽', '我的包裹概览'],
    'You have 2 parcels waiting for pickup.': ['你有 2 件包裹等待領取。', '你有 2 件包裹等待领取。'],
    'View All Parcels': ['查看所有包裹', '查看所有包裹'], 'Upcoming Booking': ['即將到來的預約', '即将到来的预约'],
    'Your next pickup slot: 12 Oct, 14:00': ['下次取件時段：10 月 12 日 14:00', '下次取件时段：10 月 12 日 14:00'],
    'Manage Booking': ['管理預約', '管理预约'], 'Quick Action': ['快捷操作', '快捷操作'],
    'No active booking.': ['目前沒有有效預約。', '目前没有有效预约。'], 'Your next pickup slot:': ['下一個取件時段：', '下一个取件时段：'],
    'Register your tracking number here': ['在此登記包裹追蹤號碼', '在此登记包裹运单号'],
    'Register Tracking Number': ['登記追蹤號碼', '登记运单号'], 'My Parcels': ['我的包裹', '我的包裹'],
    'Parcel #1': ['包裹 #1', '包裹 #1'], 'Parcel #2': ['包裹 #2', '包裹 #2'],
    'Tracking ID:': ['追蹤號碼：', '运单号：'], 'Shelf:': ['貨架：', '货架：'],
    'Status: Ready for collection': ['狀態：可以領取', '状态：可以领取'],
    'Status: Awaiting arrival': ['狀態：等待到貨', '状态：等待到货'],
    'View Parcel Details': ['查看包裹詳情', '查看包裹详情'], 'Parcel Detail': ['包裹詳情', '包裹详情'],
    'Sender: Online Shop': ['寄件人：網上商店', '寄件人：网上商店'], 'Arrival Date: 12 Oct': ['到貨日期：10 月 12 日', '到货日期：10 月 12 日'],
    'Recipient: Student': ['收件人：學生', '收件人：学生'], 'Back to My Parcels': ['返回我的包裹', '返回我的包裹'],
    'Report Issue': ['回報問題', '报告问题'], 'Enter tracking number:': ['輸入追蹤號碼：', '输入运单号：'],
    'Parcel description:': ['包裹描述：', '包裹描述：'], 'Text your feedback here': ['請在此輸入', '请在此输入'],
    'Submit': ['提交', '提交'], 'Select parcel:': ['選擇包裹：', '选择包裹：'],
    'TP2026001 (Ready for collection)': ['TP2026001（可以領取）', 'TP2026001（可以领取）'],
    'TP2026002 (Awaiting arrival)': ['TP2026002（等待到貨）', 'TP2026002（等待到货）'],
    'Select date and time slot:': ['選擇日期及時段：', '选择日期及时段：'], 'Date: 12 Oct': ['日期：10 月 12 日', '日期：10 月 12 日'],
    'Time: 14:00 - 16:00': ['時間：14:00 - 16:00', '时间：14:00 - 16:00'], 'Confirm Booking': ['確認預約', '确认预约'],
    'Not available for booking': ['暫不可預約', '暂不可预约'], 'Pickup date': ['取件日期', '取件日期'],
    'Bookings are available for today and the next 6 days.': ['可預約今天及隨後 6 天。', '可预约今天及随后 6 天。'],
    'Office hours: 09:00–20:00': ['辦公時間：09:00–20:00', '办公时间：09:00–20:00'], '24-hour time': ['24 小時制', '24 小时制'],
    'Choose time slot': ['選擇時段', '选择时段'], 'No time slot selected.': ['尚未選擇時段。', '尚未选择时段。'],
    'Available time slots': ['可選時段', '可选时段'], 'Close': ['關閉', '关闭'],
    'Select a 15-minute pickup window. Remaining capacity updates for each time.': ['請選擇 15 分鐘取件時段；每個時段會顯示剩餘名額。', '请选择 15 分钟取件时段；每个时段会显示剩余名额。'],
    'No available time slots for this date.': ['所選日期沒有可用時段。', '所选日期没有可用时段。'],
    'places left': ['個名額', '个名额'], 'Unavailable': ['不可選', '不可选'], 'Full': ['已滿', '已满'],
    'Select a valid pickup date.': ['請選擇有效的取件日期。', '请选择有效的取件日期。'],
    'Select at least one Ready parcel.': ['請至少選擇一件 Ready 包裹。', '请至少选择一件 Ready 包裹。'],
    'Choose an available time slot.': ['請選擇可用時段。', '请选择可用时段。'],
    'Booking details have been sent to your email and added to Notifications.': ['預約詳細資料已發送到你的電郵，並已加入通知。', '预约详细资料已发送到你的邮箱，并已加入通知。'],
    'Select your current booking to cancel or change it.': ['選擇現有預約以取消或更改。', '选择现有预约以取消或更改。'],
    'Cancel Booking': ['取消預約', '取消预约'], 'Change Booking': ['更改預約', '更改预约'],
    'Confirm cancellation': ['確認取消預約', '确认取消预约'], 'Are you sure you want to cancel this booking?': ['確定要取消這個預約嗎？', '确定要取消这个预约吗？'],
    'Keep Booking': ['保留預約', '保留预约'], 'Confirm Cancellation': ['確認取消', '确认取消'],
    'Your existing booking remains reserved until this change is confirmed.': ['在更改確認成功前，原預約會繼續保留。', '在更改确认成功前，原预约会继续保留。'],
    'New pickup date': ['新取件日期', '新取件日期'], 'No new time slot selected.': ['尚未選擇新時段。', '尚未选择新时段。'],
    'Confirm Change': ['確認更改', '确认更改'], 'Scheduled': ['已預約', '已预约'],
    'Booking Confirmation': ['預約確認', '预约确认'], 'Your booking is successful!': ['預約成功！', '预约成功！'],
    'Pickup Date:': ['取件日期：', '取件日期：'], 'Pickup Time:': ['取件時間：', '取件时间：'],
    'Pickup Date: 12 Oct': ['取件日期：10 月 12 日', '取件日期：10 月 12 日'],
    'Pickup Time: 14:00 - 16:00': ['取件時間：14:00 - 16:00', '取件时间：14:00 - 16:00'],
    'View QR Code': ['查看二維碼', '查看二维码'], 'Back to Home': ['返回首頁', '返回首页'],
    'QR Code for Pickup': ['取件二維碼', '取件二维码'],
    'Pickup Time: 12 Oct, 14:00 - 16:00': ['取件時間：10 月 12 日 14:00 - 16:00', '取件时间：10 月 12 日 14:00 - 16:00'],
    '[QR Code placeholder box here]': ['點擊下方按鈕顯示示範二維碼', '点击下方按钮显示演示二维码'],
    'Show this QR code to staff to collect your parcel.': ['向職員出示此二維碼以領取包裹。', '向员工出示此二维码以领取包裹。'],
    'Back to Booking Confirmation': ['返回預約確認', '返回预约确认'], 'Past Parcel 1': ['過往包裹 1', '历史包裹 1'],
    'Past Parcel 2': ['過往包裹 2', '历史包裹 2'], 'Collected Date: 05 Oct': ['領取日期：10 月 5 日', '领取日期：10 月 5 日'],
    'Collected Date: 01 Oct': ['領取日期：10 月 1 日', '领取日期：10 月 1 日'], 'Status: Collected': ['狀態：已領取', '状态：已领取'],
    'Notifications': ['通知', '通知'], 'View Notifications': ['查看通知', '查看通知'], 'No notifications.': ['沒有通知。', '没有通知。'],
    'Booking Confirmed': ['預約已確認', '预约已确认'], 'Booking Reminder': ['預約提醒', '预约提醒'], 'Parcel Arrived': ['包裹已到達', '包裹已到达'],
    'Ready for Pickup': ['可以取件', '可以取件'], 'Booking Cancelled': ['預約已取消', '预约已取消'], 'Booking Changed': ['預約已更改', '预约已更改'],
    'Pickup Completed': ['取件完成', '取件完成'],
    'You have new notifications.': ['你有新通知。', '你有新通知。'], 'You have no unread notifications.': ['你沒有未讀通知。', '你没有未读通知。'],
    'Unread notifications': ['未讀通知', '未读通知'],
    '12 Oct: Your parcel TP2026001 is ready for collection.': ['10 月 12 日：包裹 TP2026001 可以領取。', '10 月 12 日：包裹 TP2026001 可以领取。'],
    '10 Oct: Booking reminder for your pickup slot.': ['10 月 10 日：取件預約提醒。', '10 月 10 日：取件预约提醒。'],
    '08 Oct: Parcel TP2026002 arrived at warehouse.': ['10 月 8 日：包裹 TP2026002 已到達倉庫。', '10 月 8 日：包裹 TP2026002 已到达仓库。'],
    'Feedback / Issue Report': ['意見回饋／問題回報', '意见反馈／问题报告'], 'Select issue type:': ['選擇問題類型：', '选择问题类型：'],
    'Parcel damaged': ['包裹損壞', '包裹损坏'], 'Parcel missing': ['包裹遺失', '包裹丢失'], 'Wrong parcel': ['包裹錯誤', '包裹错误'],
    'Other': ['其他', '其他'], 'Description:': ['描述：', '描述：'], 'Submit Report': ['提交報告', '提交报告'],
    '← Back': ['← 返回', '← 返回'], 'Save Change': ['儲存變更', '保存更改'], 'Save Changes': ['儲存變更', '保存更改'],
    'Staff Dashboard': ['職員控制台', '员工工作台'], 'Welcome, Staff': ['歡迎，職員', '欢迎，员工'],
    'Parcel Check-in': ['包裹入庫', '包裹入库'], "Today's Bookings": ['今日預約', '今日预约'],
    'Overdue Parcels': ['逾期包裹', '逾期包裹'], 'Issue Handling': ['問題處理', '问题处理'],
    'Reports & Logs': ['報表與紀錄', '报表与日志'], 'Audit Log': ['稽核紀錄', '审计日志'],
    'Daily Summary': ['每日摘要', '每日摘要'], 'Performance Metrics': ['效能指標', '性能指标'],
    'Log entries will appear here.': ['紀錄將顯示於此。', '日志将显示在此处。'], 'Export CSV': ['匯出 CSV', '导出 CSV'],
    'validation.required': ['此欄位不能留空或只填空白字元。', '此字段不能为空或只填写空白字符。', 'This field cannot be empty or contain only whitespace.'],
    'validation.email': ['請輸入有效的電郵地址，例如 name@example.com。', '请输入有效的邮箱地址，例如 name@example.com。', 'Enter a valid email address, for example name@example.com.'],
    'validation.shelf': ['請輸入目前貨架圖內的位置，例如 A-01。', '请输入当前货架图内的位置，例如 A-01。', 'Enter a location shown in the current shelf map, for example A-01.'],
    'Scan barcode here': ['在此掃描條碼', '在此扫描条码'], 'Or enter tracking number manually': ['或手動輸入追蹤號碼', '或手动输入运单号'],
    'Tracking number': ['追蹤號碼', '运单号'], 'Confirm': ['確認', '确认'], 'Assign Shelf Location': ['分配貨架位置', '分配货架位置'],
    'Choose an available shelf or enter a shelf location manually.': ['選擇可用貨架，或手動輸入貨架位置。', '选择可用货架，或手动输入货架位置。'],
    'Occupied': ['已佔用', '已占用'], 'e.g. A-01': ['例如 A-01', '例如 A-01'], 'Register Parcel': ['登記包裹', '登记包裹'],
    "Today's Booking": ['今日預約', '今日预约'], 'All': ['全部', '全部'], 'Upcoming': ['即將開始', '即将开始'],
    'In Progress': ['進行中', '进行中'], 'Completed': ['已完成', '已完成'], 'No-show': ['未到場', '未到场'],
    '3 bookings, 5 parcels': ['3 個預約，5 件包裹', '3 个预约，5 件包裹'], '2 bookings, 4 parcels': ['2 個預約，4 件包裹', '2 个预约，4 件包裹'],
    '4 bookings, 6 parcels': ['4 個預約，6 件包裹', '4 个预约，6 件包裹'], '1 booking, 1 parcel': ['1 個預約，1 件包裹', '1 个预约，1 件包裹'],
    'QR Verification': ['二維碼驗證', '二维码验证'], 'Scan QR code here': ['在此掃描二維碼', '在此扫描二维码'],
    'Align QR code within the frame': ['將二維碼對準框內', '将二维码对准框内'], 'Verification Result': ['驗證結果', '验证结果'],
    'Booking Verified': ['預約已驗證', '预约已验证'], 'Customer:': ['客戶：', '客户：'], 'Parcels: 2': ['包裹：2 件', '包裹：2 件'],
    'Confirm Handover': ['確認交收', '确认交接'], 'Handover Completed': ['交收已完成', '交接已完成'], 'QR status:': ['二維碼狀態：', '二维码状态：'],
    'Active': ['有效', '有效'], 'Invalid': ['已失效', '已失效'], 'Overdue: 3 days': ['已逾期：3 天', '已逾期：3 天'],
    'Overdue: 5 days': ['已逾期：5 天', '已逾期：5 天'], 'Overdue: 7 days': ['已逾期：7 天', '已逾期：7 天'],
    'Last notified:': ['上次通知：', '上次通知：'], 'Contact': ['聯絡', '联系'], 'Parcel Lookup': ['包裹查詢', '包裹查询'],
    'Search by tracking number': ['按追蹤號碼搜尋', '按运单号搜索'], 'Status: Ready': ['狀態：可以領取', '状态：可以领取'],
    'Status: Released': ['狀態：已交收', '状态：已交接'], 'Status: Unmatched': ['狀態：未配對', '状态：未匹配'],
    'Issue ID: ISS-001': ['問題編號：ISS-001', '问题编号：ISS-001'], 'Type: Damaged': ['類型：損壞', '类型：损坏'],
    'Parcel: TRK123456': ['包裹：TRK123456', '包裹：TRK123456'],
    'Package box was damaged on arrival.': ['包裹外箱到貨時已損壞。', '包裹外箱到货时已损坏。'],
    'Investigation Notes': ['調查筆記', '调查笔记'], 'Mark as Resolved': ['標記為已解決', '标记为已解决'], 'Close Issue': ['關閉問題', '关闭问题'],
    'Data Range': ['日期範圍', '日期范围'], 'Actor': ['操作人員', '操作人员'], 'Action Type': ['操作類型', '操作类型'], 'Search': ['搜尋', '搜索'],
    'Select Date': ['選擇日期', '选择日期'], 'Summary for:': ['摘要日期：', '摘要日期：'], 'Total Parcels: 45': ['包裹總數：45', '包裹总数：45'],
    'Total Bookings: 32': ['預約總數：32', '预约总数：32'], 'No-show Rate: 8%': ['未到場比率：8%', '未到场比率：8%'],
    'Average Pickup Time: 12 mins': ['平均取件時間：12 分鐘', '平均取件时间：12 分钟'], 'Overdue Count: 5': ['逾期數量：5', '逾期数量：5'],
    'Incidents: 2': ['事故數量：2', '事故数量：2'], 'Peak Hours:': ['繁忙時段：', '繁忙时段：'], 'Busiest Time:': ['最繁忙時間：', '最繁忙时间：'],
    'Staff Utilization:': ['職員使用率：', '员工使用率：'], 'System Uptime:': ['系統正常運作率：', '系统正常运行率：'],
    'Chart will appear here.': ['圖表將顯示於此。', '图表将显示在此处。'], 'Slot Management': ['時段管理', '时段管理'],
    'Shelf Management': ['貨架管理', '货架管理'], '+ Add Slot': ['+ 新增時段', '+ 新增时段'],
    'Shelf Layout': ['貨架配置', '货架布局'], 'Letters run horizontally and numbers run vertically. Shelf locations are generated automatically in A-01 format.': ['英文字母橫向排列，數字縱向排列；系統以 A-01 格式自動產生貨架位置。', '英文字母横向排列，数字纵向排列；系统以 A-01 格式自动生成货架位置。'],
    'Columns (A–Z)': ['欄位（A–Z）', '栏位（A–Z）'], 'Rows (1–9)': ['列數（1–9）', '列数（1–9）'],
    'Generate Shelves': ['產生貨架', '生成货架'], 'Shelf layout updated.': ['貨架配置已更新。', '货架布局已更新。'],
    'Date | Start Time | End Time | Capacity | Booked | Actions': ['日期 | 開始時間 | 結束時間 | 容量 | 已預約 | 操作', '日期 | 开始时间 | 结束时间 | 容量 | 已预约 | 操作'],
    'Location | Capacity | Current | Status | Actions': ['位置 | 容量 | 目前數量 | 狀態 | 操作', '位置 | 容量 | 当前数量 | 状态 | 操作'],
    'Available': ['可使用', '可使用'], 'Empty': ['空置', '空置'], 'Edit/Delete': ['編輯／刪除', '编辑／删除'],
    'Current booking': ['目前預約', '当前预约'],
    'You already have an active booking.': ['你已有一個有效預約，請先管理現有預約。', '你已有一个有效预约，请先管理现有预约。'],
    'The selected time slot is no longer available.': ['所選時段已不可用，請重新選擇。', '所选时段已不可用，请重新选择。'],
    'Manage date': ['管理日期', '管理日期'], 'Date': ['日期', '日期'], 'Start Time': ['開始時間', '开始时间'], 'End Time': ['結束時間', '结束时间'],
    'Capacity': ['容量', '容量'], 'Booked': ['已預約', '已预约'], 'Actions': ['操作', '操作'], 'Time slot table': ['時段表格', '时段表格'],
    'Add Slot': ['新增時段', '新增时段'], 'Edit Slot': ['編輯時段', '编辑时段'], 'Edit': ['編輯', '编辑'], 'Delete': ['刪除', '删除'], 'Save Slot': ['儲存時段', '保存时段'],
    'No time slots for this date.': ['所選日期沒有時段。', '所选日期没有时段。'],
    'Confirm slot deletion': ['確認刪除時段', '确认删除时段'], 'Are you sure you want to delete this time slot?': ['確定要刪除這個時段嗎？', '确定要删除这个时段吗？'], 'Delete Slot': ['刪除時段', '删除时段'],
    'Capacity is below the booked count. Customer availability will be 0.': ['容量低於已預約數量；Customer 可用名額將顯示為 0。', '容量低于已预约数量；Customer 可用名额将显示为 0。'],
    'A booked slot only allows capacity changes.': ['已有預約的時段只允許修改容量。', '已有预约的时段只允许修改容量。'],
    'Enter a valid future date, time and non-negative whole-number capacity.': ['請輸入有效的未來日期、時間及非負整數容量。', '请输入有效的未来日期、时间及非负整数容量。'],
    'A time slot already exists for this date and start time.': ['此日期及開始時間已有時段。', '此日期及开始时间已有时段。'],
    'This time slot no longer exists.': ['此時段已不存在。', '此时段已不存在。'],
    'Slot saved.': ['時段已儲存。', '时段已保存。'],
    'Slot saved. Existing bookings are kept and customer availability is 0.': ['時段已儲存；既有預約會保留，Customer 可用名額為 0。', '时段已保存；现有预约会保留，Customer 可用名额为 0。'],
    'This time slot cannot be deleted because it has bookings.': ['此時段已有預約，不能刪除。', '此时段已有预约，不能删除。'],
    'Slot deleted.': ['時段已刪除。', '时段已删除。'],
    'The next pickup slot is available ': ['下一個可預約取件時段為 10 月 12 日 14:00。', '下一个可预约取件时段为 10 月 12 日 14:00。'],
  };
  const languages = ['en', 'zh-Hant', 'zh-Hans'];
  let language = 'en';
  try { const saved = localStorage.getItem('mu88.language'); if (languages.includes(saved)) language = saved; } catch { /* Read-only browser: English remains usable. */ }
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  function t(key) {
    const entry = messages[key];
    return entry ? (language === 'en' ? entry[2] || key : entry[language === 'zh-Hant' ? 0 : 1]) : key;
  }
  function translateText(value) {
    const trimmed = value.trim();
    if (messages[trimmed]) return value.replace(trimmed, t(trimmed));
    if (trimmed.includes(' | ')) return value.split(' | ').map(part => translateText(part)).join(' | ');
    for (const prefix of ['Tracking ID:', 'Shelf:', 'Student ID:', 'Email:', 'Customer:', 'Last notified:']) {
      if (trimmed.startsWith(prefix)) return value.replace(prefix, t(prefix));
    }
    return value;
  }
  function apply(scope = document.body) {
    document.documentElement.lang = language;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement.closest('script, style, [data-no-i18n], [data-i18n]')) continue;
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      node.nodeValue = translateText(originalText.get(node));
    }
    scope.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
    scope.querySelectorAll('[placeholder], [aria-label]').forEach(element => {
      if (!originalAttributes.has(element)) originalAttributes.set(element, Object.fromEntries(['placeholder', 'aria-label'].filter(attr => element.hasAttribute(attr)).map(attr => [attr, element.getAttribute(attr)])));
      for (const [attr, value] of Object.entries(originalAttributes.get(element))) element.setAttribute(attr, t(value));
    });
    scope.querySelectorAll('[data-language-select]').forEach(select => { select.value = language; });
    const title = document.querySelector('h1');
    if (title) document.title = title.textContent + ' – MU88 Parcel';
  }
  function setLanguage(value) {
    if (!languages.includes(value)) return;
    localStorage.setItem('mu88.language', value);
    language = value;
    apply();
  }
  window.MU88I18n = { t, apply, setLanguage, get language() { return language; } };
})();
