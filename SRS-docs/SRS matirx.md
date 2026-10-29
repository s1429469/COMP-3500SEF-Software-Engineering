# 軟件需求追蹤矩陣（Software Requirements Traceability Matrix）

 
需求基線：`SRS.md` v1.0（2026-10-06）  
參照：https://testingparcel.pages.dev/login

## 1. 目的與範圍

本文件把 SRS 的功能需求（FR-01 至 FR-22）及非功能需求（NFR-01 至 NFR-08）目前前端原型、程式證據與建議驗收測試。比較範圍以根目錄登入／註冊頁，以及 `/customer`、`/staff`、`/admin`、`/assets` 的前端程式為主。


狀態定義：

- **前端符合**：在目前原型中已具備可操作的前端流程；若需求同時涉及後端，仍會另外標出界限。
- **部分符合**：已有畫面或部分互動，但缺少關鍵流程、後端資料、授權或整合。
- **未符合**：沒有相應功能，或只有不能完成用例的靜態內容。
- **待系統驗證**：不能只從前端程式證明，必須使用後端、真實整合、效能或跨瀏覽器測試。
- **可選未實作**：SRS 標記為 Could have，本次未實作不應阻塞 Must-have 驗收。

## 2. 主要功能問題

### 2.1 共用登入、身份與導覽

- Customer、Staff、Admin 分別使用三個靜態登入頁；Login 實際是普通連結，無帳密驗證、會話、角色導向或鎖定。
- 根目錄 `index.html` 直接列出全部角色頁面，任何人均可開啟 Staff／Admin URL。
- 語言系統無效，前端應該實現3種語言轉換。`<input type="text" value="English ▼">`改爲`<select>`作爲下拉式選單供用戶選擇，減少操作步驟。**注意**:選單不應該超出用戶設備的界面大小！
- 沒有 Customer 註冊、OTP（後端處理）、登出、修改密碼或角色存取控制。需要預留接口鏈接後端處理。
- Customer 的 `Menu` 是無功能的 `href="#"`；設定頁的 Change Password 按鈕沒有事件處理，需要加入交互功能。
- 表單多數不是 `<form>`，Submit／Confirm 只是連結或無事件按鈕；沒有必填、純空白及 Email 格式驗證。
-根目錄 `index.html` 應該改爲單一login入口。用戶需要通過login/register來進入所屬端口頁面。詳情查看：
![圖片](1.png)
- 1. 加入注冊功能，注冊功能只是開放給customer使用。staff和admin使用email login
- 2. 右上角加入切換語言功能。客戶可以隨意切換English,簡體中文，繁體中文 
- 3. 加入判斷：用戶沒有輸入文字的時候，需要在inputbox下加入提示：`此字段不能為空或只填寫空白字符`；`This field cannot be empty or contain only whitespace.`
- 加入Register頁面/注冊頁面：需要包含用戶姓名，用戶電郵，用戶學號，密碼，及確認密碼
![Register](image.png)密碼inputbox加入提示：至少8個字符;
    - 確認密碼Inputbox需要保證與密碼inputbox一致，否則提示：`The passwords do not match.`,`兩次輸入的密碼不正確。`
    - 密碼不應以明文形式出現在前端，後端，數據庫中。需要透過加密(e.g. hash)防止密碼泄露。
    - 郵件輸入應該有email判斷，防止輸入無效信息。至少符合 "xxx@xxx.xxx" 這樣的英數字串形式！前端應該透過正規表示式參數驗證：`<input type="email" required="required" pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$"/>`

### 2.2 Customer 功能

- My Parcels、Parcel Detail、Pickup History 均為固定示例；沒有按登入帳戶隔離資料、搜尋、完整狀態歷史或空結果狀態，需要與後端鏈接
- Book Pickup 固定顯示 `12 Oct`、`14:00–16:00`，並非 SRS 要求的 15 分鐘時段；沒有七天日期選擇、剩餘容量、滿額狀態。
- 所有頁面內容硬編碼在 HTML，沒有預留資料接口。
- `Awaiting arrival` 包裹仍可勾選預約，不符合 Ready 包裹才可預約的用例前置條件。
- Home 的 Manage Booking 只是重新進入 Book Pickup；沒有取消、改期、確認或容量釋放流程。
- Home頁面缺少進入Notification的入口。
###### 建議加入以上補缺功能：
- 1. Home 頁面加上Nontification入口。如圖所示![notification](3.png)
- 2. 左上角的Menu做Dropbox選單，可以引導客戶去玩不同頁面包括Setting,Home, notifications,Book PickUp, Qr Code Display, Pickup History, Feedback.![photo](4.png)
- 3.Book PickUp 功能需要加入選擇日期及時段交互功能。![photoes](6.png)1. 用戶可以選擇日期和選擇時間段，然後最後確認 2. 等待到貨(Awaiting arrival)為不可選擇狀態。3.
- 選擇時間段：
![alt text](7.png)
額滿或者不可選的時間段設置為灰色，且無法選中。可選的時間段設置爲綠色，并顯示餘額
- Booking Confirmation加上提示`Booking details have been sent to your email and added to Notifications.`
- Booking Management需要加入取消和修改booking功能![book](105.png)
1. 點擊booking，跳出彈窗，要求用戶修改或者取消Booking。彈窗包括取消按鈕（紅色），更改預約按鈕，和返回按鈕（推出彈窗）。
2. 點擊取消按鈕 -> 取消預約；點擊更改預約按鈕 --> 彈出選擇時間slot的彈窗，用戶選擇新的時間段和確認 --> 預約修改。
- Setting 功能的change Password加入修改密碼彈窗：
![book](14.png)
包括現有密碼，修改密碼和確認新密碼。修改密碼需要留有後台接口，修改數據庫密碼。不單只是前端頁面的修改！
- booking management的slot date, slot time, 資料包括需要做接口。而不是純前端資料。
### 2.3 Staff 功能

- Parcel Check-in 與 Shelf Assignment 幾乎是重複頁面；掃描區、Confirm 和 Register Parcel 都沒有業務處理。
- Today's Bookings 的狀態是 `<span>`，不能篩選或排序；資料全部固定。
- QR Verification 在尚未掃描前已顯示 `Booking Verified`，容易造成錯誤成功狀態；Confirm Handover 沒有作用。
- Overdue 的 Contact、Parcel Lookup 搜尋、Issue 狀態按鈕均沒有事件處理，也沒有紀錄 Staff ID、時間戳、聯絡次數或調查歷史。需要後台接入前端補充功能
- Staff 介面未明確針對平板／電腦的觸控尺寸及版面驗收。
###### 建議加入補缺功能：
- 刪除Parcel Check-in 與 Shelf Assignment的重複頁面。整合為統一頁面。參考如下：
![shelf](10.png)
- 加入GUI shelf assignment:「6×5 字母×數字網格 + 紅＝占用／灰＝空閒 + 點選寫回文字框 + Admin 改欄列數重繪」字母為A-Z(默認A-F) 數字為01-09 (默認01-05) Staff點擊GUI后，下方inputbox自動顯示shelf location。
- Today's Bookings 的狀態加入篩選功能。點擊All, Upcoming, In Progress, Completed可以分別篩選下方的Booking list
- 加入Desktop的響應式設計。現有設計只保留了平板的響應式設計。平板端參數參考 (768px - 1023px)	Desktop端參數參考 (1024px 以上)
- staff-dashboard應該加入 QR Verification和Parcel LookUp的兩個入口。Dashboard 總共應該有6個button 入口前往不同頁面。
### 2.4 Admin 功能

- Reports & Logs 沒有 Slot Management／Shelf Management 入口；管理頁存在但不能從主流程到達。
- Audit Log 的 Date Range、Actor、Action Type 只是文字，沒有輸入控制、結果、分頁或可用 CSV 匯出。
- Daily Summary 的 Select Date 是無功能按鈕，摘要數字固定。
###### 建議加入補缺功能：
- Reports & Logs頁面加入Slot Management／Shelf Management 入口
- Daily Summary 的 Select Date button 修改為可以篩選日期的button
- Slot Management 的表格沒有交付功能，需要轉換為真正的表格，并且間距需要自動對齊。詳情如下：
![slot](11.png)
1. Manage Date的日期可以調節，不可以選用當日過去的日期
2. Edit和Delete功能可以點擊。點擊Edit --> 出現彈窗![slot1](11.1.png)admin可以選擇日期，時間段（15分鐘），調整容量；點擊Delete ——> 出現彈窗![slot2](11.2.png)
admin需要雙重確認方可刪除，避免誤碰。
3. 右上方add slot按鈕可以加入時間段，彈窗與slot1一致
- slot management日期選擇需要阻擋過去時間，及重複時間段
- slot management儲存在數據庫，需要後台交互
- Shelf management 改成貨架配置產生器 + 網格 GUI。![shelf](13.png) 
_ slot management和shelf management應該預留接口，從database獲取數據。
1. Column(A-Z) 和 Rows（1-9）為下拉選單，位置碼采用`單字母（A-Z） + 列好(01-09) `
2. 網格默認為6×5 網格；軸標、紅＝占用／灰＝空閒、圖例、點格切換。
3. admin選擇Column(A-Z) 和 Rows（1-9）后可以點擊Generate Shelves生成新的網格。客戶端需要同步更新！
4. admin可以透過點擊網格封鎖貨架位置/重新開放貨架位置
- Setting的language補充缺乏的語言需求。
- 加入修改密碼button，點擊button可以修改密碼。

## 3. 功能需求追蹤矩陣

| Requirement ID | 優先級／Use Case | SRS 需求摘要 | 前端需求缺漏 | 目前完成前端參照版本 | 需要測試的項目 |
|---|---|---|---|---|---|
| FR-01 | M／UC-01 | Customer 使用 Email 及 OTP 註冊 | 沒有註冊頁、確認密碼、OTP 輸入框及驗證提示 | `register.html` 提供姓名、Email、Student ID、密碼、確認密碼及示範 OTP 彈窗；只允許 Customer 註冊  | 必填及純空白提示；Email 格式；密碼長度；確認密碼一致；OTP 輸入及錯誤提示；重發倒數；Customer-only 註冊 |
| FR-02 | M／UC-01 | 連續三次登入失敗後鎖定帳戶 15 分鐘 | Login 只是直接跳頁連結，沒有錯誤密碼或鎖定提示 | 共用登入頁提供錯誤訊息及本機鎖定狀態；到期後失敗次數未清零的前端問題仍存在 |  第一次及第二次失敗提示；第三次鎖定；鎖定中正確密碼被拒；到期後嘗試次數重置；成功登入後重置；不同帳戶互不影響 |
| FR-03 | C／UC-01 | Google 登入／註冊 | 沒有 Google 登入入口 | 目前版本亦未提供 Google 登入介面 | 登入入口；取消返回；載入狀態；錯誤提示 |
| FR-04 | C／UC-01 | WeChat OAuth QR 登入／註冊 | 沒有 WeChat 登入入口或 QR 登入介面 | 目前版本亦未提供 WeChat 登入介面 |  登入入口；QR 顯示；等待狀態；過期提示；取消返回 |
| FR-05 | M／UC-03 | 顯示 Customer 包裹、描述、貨架及狀態歷史 | 包裹列表及詳情只有固定示例，缺少完整狀態歷史和空結果畫面 | `c03`／`c04` 保留包裹展示，加入共用導覽及翻譯；歷史與空結果介面仍未補足 | 包裹列表至詳情跳轉；tracking／status／shelf 顯示；長文字換行；無包裹提示；狀態歷史呈現 |
| FR-06 | S／UC-03 | Customer 可用 tracking number 搜尋包裹 | Customer 沒有搜尋輸入、搜尋操作或結果提示 | 目前 Customer 仍沒有搜尋功能；Staff Lookup 不等同 Customer 搜尋 | 搜尋輸入；空白提示；符合結果；無結果提示；清除搜尋 |
| FR-07 | M／UC-02 | 15 分鐘時段，顯示今天、七天視圖及剩餘容量 | 固定顯示 `12 Oct`、`14:00–16:00`；沒有日期選擇、時段彈窗、滿額狀態；未到貨包裹仍可選 | `c06-book-pickup.html` 提供今天起七天、09:00–20:00、15 分鐘時段、24 小時制、剩餘名額及 Ready-only；時段讀取 Admin 本機設定 | 日期邊界；過去日期不可選；15 分鐘間隔；最後時段19:45–20:00；剩餘名額；滿額不可選；非Ready不可選；確認頁日期時間一致 |
| FR-08 | M／UC-02 | 每時段最大容量；完成取件不重開容量 | 無容量、已預約數量、滿額提示及操作後數量更新 | 前端共用 Slot 資料，容量預設50；預約增加 booked，取消減少，改期成功後轉移，完成交收不減少 | 預設容量50；預約後數量增加；取消後數量減少；改期後名額轉移；交收後容量不釋放；容量低於booked顯示滿額；失效選擇提交提示 |
| FR-09 | M／UC-04 | 預約確認後顯示一次性 QR | QR 為固定裝飾圖，預約日期及時間固定 | `c08-qr-code.html` 顯示本機預約日期及時間；QR 圖案仍為展示用途 |  View QR 按鈕；QR 區域尺寸；預約資訊一致；無預約時呈現；QR 顯示失敗提示 |
| FR-10 | M／UC-04 | 全部包裹交收後 QR 失效並拒絕重用 | Confirm Handover 無作用，沒有失效狀態 | `s06`／`c08` 可在最終交收操作後顯示 Completed／Invalid；尚無逐件完成判斷介面 | 交收完成回饋；Customer失效標籤；避免重複確認；無預約時處理；部分包裹未完成的狀態呈現 |
| FR-11 | M／UC-05 | 包裹及預約通知 | Notifications 只有固定文字；Home 缺少通知入口和未讀提示 | Home及Menu提供Notifications入口；顯示未讀紅點及本機新增通知；確認頁加入電郵提示文案 | Home通知入口；Menu通知入口；未讀紅點；查看後已讀狀態；新增通知呈現；預約成功提示；空通知畫面 |
| FR-12 | M／UC-09 | Ready 超過72小時標記 Overdue | 逾期頁只有固定天數及狀態，沒有不同資料狀態的呈現 | `s07-overdue-parcels.html` 仍使用示例列表，新增翻譯及響應式排版 | 逾期天數顯示；狀態文字與顏色；長編號換行；無逾期資料提示 |
| FR-13 | S／UC-06 | 三角色可選英文、簡體中文、繁體中文 | 只有English／中文checkbox，可同時勾選；無簡繁區分及套用互動 | 三角色均可切換三語；底部自訂語言選單向上展開，支援鍵盤操作 |  三語切換；選中狀態；向上展開；方向鍵操作；Enter選擇；Escape關閉；外部點擊關閉；窄畫面不裁切 |
| FR-14 | S／UC-06 | 語言偏好一致套用至UI、訊息、日期時間及通知 | 無翻譯引擎及偏好保存；日期時間寫死 | 目前保存瀏覽器語言偏好，主要UI及動態預約日期可切換；部分動態通知內容仍未完整翻譯 |  跨頁保持語言；重新載入保持語言；日期變數格式；24小時制；表單錯誤翻譯；動態通知翻譯；切換語言不改變預約時間 |
| FR-15 | S／UC-06 | 首次登入偵測瀏覽器語言，無匹配時預設英文 | 固定英文，無首次語言預選 | 目前仍使用英文或已保存偏好啟動 | 首次簡體預選；首次繁體預選；英文預選；不支援語言回退；已保存偏好優先 |
| FR-16 | M／UC-07 | Staff掃描／手輸tracking number及分配貨架 | 輸入框缺少驗證；沒有完整入庫互動及結果提示 | `s03`／`s04` 加入必填驗證、手動輸入及貨架選擇；掃描和完整登記結果介面仍未提供 |  tracking必填；純空白提示；貨架必填；位置格式及範圍；手動輸入；登記成功／失敗回饋 |
| FR-16A | M／UC-07 | 互動貨架圖、占用不可選、點選回填及手動輸入 | 沒有GUI網格、軸標、占用提示或文字回填 | 提供A–Z橫向、1–9縱向網格，預設A–F×1–5；顯示A-01格式，點選可用位置回填輸入框 |  預設6×5網格；軸標方向；位置碼格式；紅／灰圖例；占用不可選；可用位置回填；手動輸入範圍；Admin調整後Staff配置 |
| FR-17 | C／UC-08 | Dashboard顯示每日預約、top 3時段及滿額時段數 | Dashboard只有導覽，缺少指定統計 | 新版增加導覽及Booking篩選，但仍沒有FR-17指定統計；狀態篩選對應UC-08 |  每日摘要呈現；top 3排序；滿額時段數；無資料狀態 |
| FR-18 | M／UC-09 | Overdue聯絡及跟進視窗，呈現訊息與聯絡次數 | Contact按鈕無作用，Customer沒有跟進視窗 | 目前仍缺少Contact彈窗、聯絡歷史及Customer跟進介面 |Contact開啟；訊息欄位驗證；聯絡次數；聯絡時間；跟進歷史；關閉返回 |
| FR-19 | M／UC-04 | Staff／Customer逐件掃描barcode或手輸tracking number交收 | 無逐件掃描／手輸介面；尚未掃描已顯示verified | 目前最終Confirm Handover可更新本機狀態，但逐件交收介面仍缺 | 逐件結果顯示；手動輸入入口；錯誤編號提示；重複掃描提示；完成交收操作回饋 |
| FR-20 | S／UC-01 | Email OTP 10 分鐘失效 | 舊版沒有 OTP | 無|  重發使舊碼失效測試 |
| FR-21 | S／UC-13 | Admin 建立／編輯唯一 shelf、slot 及容量／availability | Slot／Shelf 表格固定，所有 CRUD 無作用 | `<table>`沒有任何互動且button|  唯一 shelf測試；edit／delete shelf/time slot測試；slot CRUD／差capacity不可以為負容量測試；降低容量保留既有 booking測試 |
| FR-22 | M | Scheduled booking 可在寬限期結束前取消／改期；取消撤銷 QR 並釋放 reservation | 沒有 Manage Booking；Home 的按鈕只返回 Book Pickup | `customer/c14-manage-booking.html`：顯示現有 booking，取消／改期均需最終確認；改期成功後才替換舊 booking；取消使本機 QR 無效 | 取消確認測試；改期前保留舊 booking測試；其餘測試需要等後台完成包括Expired Qr code無效，取消booking，qr code無效測試 |


