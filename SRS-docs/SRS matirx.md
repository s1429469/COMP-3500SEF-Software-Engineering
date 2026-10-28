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
- 沒有 Customer 註冊、OTP（後端處理）、登出、修改密碼或角色存取控制。
- Customer 的 `Menu` 是無功能的 `href="#"`；設定頁的 Change Password 按鈕沒有事件處理，需要加入交互功能。
- 表單多數不是 `<form>`，Submit／Confirm 只是連結或無事件按鈕；沒有必填、純空白及 Email 格式驗證。
- 3個登錄頁面整合為一個login 頁面。詳情查看：
![圖片](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/1.png)
- 1. 加入注冊功能，注冊功能只是開放給customer使用。staff和admin使用email login
- 2. 右上角加入切換語言功能。客戶可以説隨意切換English,簡體中文，繁體中文 
- 3. 加入判斷：用戶沒有輸入文字的時候，需要在inputbox下加入提示：`此字段不能為空或只填寫空白字符`；`This field cannot be empty or contain only whitespace.`
- 加入Register頁面/注冊頁面：需要包含用戶姓名，用戶電郵，用戶學號，密碼，及確認密碼
![Register](image.png)密碼inputbox加入提示：至少8個字符
    確認密碼Inputbox需要保證與密碼inputbox一致，否則提示：`The passwords do not match.`,`兩次輸入的密碼不正確。`

### 2.2 Customer 功能

- My Parcels、Parcel Detail、Pickup History 均為固定示例；沒有按登入帳戶隔離資料、搜尋、完整狀態歷史或空結果狀態，需要與後端鏈接
- Book Pickup 固定顯示 `12 Oct`、`14:00–16:00`，並非 SRS 要求的 15 分鐘時段；沒有七天日期選擇、剩餘容量、滿額狀態。
- `Awaiting arrival` 包裹仍可勾選預約，不符合 Ready 包裹才可預約的用例前置條件。
- Home 的 Manage Booking 只是重新進入 Book Pickup；沒有取消、改期、確認或容量釋放流程。
- Home頁面缺少進入Notification的入口。
###### 建議加入以上補缺功能：
- 1. Home 頁面加上Nontification入口。如圖所示![notification](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/3.png)
- 2. 左上角的Menu做Dropbox選單，可以引導客戶去玩不同頁面包括Setting,Home, notifications,Book PickUp, Qr Code Display, Pickup History, Feedback.![photo](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/4.png)
- 3.Book PickUp 功能需要加入選擇日期及時段交互功能。![photoes](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/6.png)1. 用戶可以選擇日期和選擇時間段，然後最後確認 2. 等待到貨(Awaiting arrival)為不可選擇狀態。3.
- 選擇時間段：
![alt text](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/7.png)
額滿或者不可選的時間段設置為灰色，且無法選中。可選的時間段設置爲綠色，并顯示餘額
- Booking Confirmation加上提示`Booking details have been sent to your email and added to Notifications.`
- Booking Management需要加入取消和修改booking功能![book](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/105.png)
1. 點擊booking，跳出彈窗，要求用戶修改或者取消Booking。彈窗包括取消按鈕（紅色），更改預約按鈕，和返回按鈕（推出彈窗）。
2. 點擊取消按鈕 -> 取消預約；點擊更改預約按鈕 --> 彈出選擇時間slot的彈窗，用戶選擇新的時間段和確認 --> 預約修改。
- Setting 功能的change Password加入修改密碼彈窗：
![book](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/14.png)
包括現有密碼，修改密碼和確認新密碼。修改密碼需要留有後台接口，修改數據庫密碼。不單只是前端頁面的修改！
### 2.3 Staff 功能

- Parcel Check-in 與 Shelf Assignment 幾乎是重複頁面；掃描區、Confirm 和 Register Parcel 都沒有業務處理。
- Today's Bookings 的狀態是 `<span>`，不能篩選或排序；資料全部固定。
- QR Verification 在尚未掃描前已顯示 `Booking Verified`，容易造成錯誤成功狀態；Confirm Handover 沒有作用。
- Overdue 的 Contact、Parcel Lookup 搜尋、Issue 狀態按鈕均沒有事件處理，也沒有紀錄 Staff ID、時間戳、聯絡次數或調查歷史。需要後台接入前端補充功能
- Staff 介面未明確針對平板／電腦的觸控尺寸及版面驗收。
###### 建議加入補缺功能：
- 刪除Parcel Check-in 與 Shelf Assignment的重複頁面。整合為統一頁面。參考如下：
![shelf](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/10.png)
- 加入GUI shelf assignment:「6×5 字母×數字網格 + 紅＝占用／灰＝空閒 + 點選寫回文字框 + Admin 改欄列數重繪」字母為A-Z(默認A-F) 數字為01-09 (默認01-05) Staff點擊GUI后，下方inputbox自動顯示shelf location。
- Today's Bookings 的狀態加入篩選功能。點擊All, Upcoming, In Progress, Completed可以分別篩選下方的Booking list
- 加入Desktop的響應式設計。現有設計只保留了平板的響應式設計。
- staff-dashboard應該加入 QR Verification和Parcel LookUp的兩個入口。Dashboard 總共應該有6個button 入口前往不同頁面。
### 2.4 Admin 功能

- Reports & Logs 沒有 Slot Management／Shelf Management 入口；管理頁存在但不易從主流程到達。
- Audit Log 的 Date Range、Actor、Action Type 只是文字，沒有輸入控制、結果、分頁或可用 CSV 匯出。
- Daily Summary 的 Select Date 是無功能按鈕，摘要數字固定。
###### 建議加入補缺功能：
- Reports & Logs頁面加入Slot Management／Shelf Management 入口
- Daily Summary 的 Select Date button 修改為可以篩選日期的button
- Slot Management 的表格沒有交付功能，需要轉換為真正的表格，并且間距需要自動對齊。詳情如下：
![slot](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/11.png)
1. Manage Date的日期可以調節，不可以選用當日過去的日期
2. Edit和Delete功能可以點擊。點擊Edit --> 出現彈窗![slot1](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/11.1.png)admin可以選擇日期，時間段（15分鐘），調整容量；點擊Delete ——> 出現彈窗![slot2](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/11.2.png)
admin需要雙重確認方可刪除，避免誤碰。
3. 右上方add slot按鈕可以加入時間段，彈窗與slot1一致
- slot management日期選擇需要阻擋過去時間，及重複時間段
- slot management儲存在數據庫，需要後台交互
- Shelf management 改成貨架配置產生器 + 網格 GUI。![shelf](/COMP-3500SEF-Software-Engineering/docs/SRS-DOCS/13.png) 
1. Column(A-Z) 和 Rows（1-9）為下拉選單，位置碼采用`單字母（A-Z） + 列好(01-09) `
2. 網格默認為6×5 網格；軸標、紅＝占用／灰＝空閒、圖例、點格切換。
3. admin選擇Column(A-Z) 和 Rows（1-9）后可以點擊Generate Shelves生成新的網格。客戶端需要同步更新！
4. admin可以透過點擊網格封鎖貨架位置/重新開放貨架位置
- Setting的language補充缺乏的語言需求。
- 加入修改密碼button，點擊button可以修改密碼。

## 3. 功能需求追蹤矩陣

| Requirement ID | 優先級／Use Case | SRS 需求摘要 | 舊版問題或缺漏 | 目前原型 | 目前狀態 | 建議驗收／Test ID |
|---|---|---|---|---|---|---|
| FR-01 | M／UC-01 | Customer 使用 Email 及 OTP 註冊 | 只有靜態 Customer 登入；無 Register、OTP 或帳戶建立 | `register.html`、`assets/js/auth.js`、`assets/js/app.js`：Customer-only 註冊、六位 OTP、驗證後建立本機帳戶；OTP 目前直接顯示為 demo code | 部分符合：缺真實 Email、服務端 OTP、嘗試限制 | TC-AUTH-01：有效／無效／過期 OTP；TC-AUTH-02：Customer-only 註冊 |
| FR-02 | M／UC-01 | 連續三次登入失敗後鎖定帳戶 15 分鐘 | 無認證及失敗次數，任何輸入均可進入頁面 | `login.html`、`assets/js/auth.js`：同一瀏覽器內按帳戶計數並鎖定。已知缺陷：鎖定期結束後若第一次仍輸入錯誤密碼，舊的 `failedAttempts=3` 未先清零，會立即再次鎖定 | 部分符合：localStorage 不能跨裝置，也可被清除；鎖定到期邏輯需修正 | TC-AUTH-03：第 3 次鎖定；TC-AUTH-04：鎖定中正確密碼被拒；TC-AUTH-05：15 分鐘後重新獲得 3 次機會；TC-AUTH-06：不同帳戶互不影響 |
| FR-03 | C／UC-01 | Google 登入／註冊 | 未實作 | 目前原型仍未實作 | 可選未實作 | TC-OAUTH-01：Google 成功、取消及失敗回傳（若納入範圍） |
| FR-04 | C／UC-01 | WeChat OAuth QR 登入／註冊 | 未實作 | 目前原型仍未實作 | 可選未實作 | TC-OAUTH-02：WeChat QR 成功、過期及取消（若納入範圍） |
| FR-05 | M／UC-03 | 顯示登入 Customer 的所有包裹、描述、貨架及狀態歷史 | `c03`／`c04` 只有兩件固定包裹，沒有完整歷史或帳戶隔離 | `customer/c03-my-parcels.html`、`c04-parcel-detail.html` 仍主要是固定資料| 部分符合：有展示 UI，缺真實查詢、歷史、空結果及資料隔離 | TC-PARCEL-01：只返回本人包裹；TC-PARCEL-02：狀態歷史順序；TC-PARCEL-03：零包裹狀態 |
| FR-06 | S／UC-03 | Customer 可用 tracking number 搜尋包裹 | Customer 沒有搜尋；Staff lookup 輸入框沒有處理 | 目前仍沒有 Customer 搜尋；`staff/s08-parcel-lookup.html` 仍是靜態列表 | 未符合 | TC-PARCEL-04：有效、無結果、空白及他人 tracking number |
| FR-07 | M／UC-02 | 15 分鐘時段，顯示今天及七天視圖和剩餘容量 | 固定 `12 Oct`、`14:00–16:00`；無日期選擇、容量、滿額或時段彈窗 | `customer/c06-book-pickup.html`、`assets/js/app.js`：今天起七天、09:00–20:00、15 分鐘時段、24 小時制、剩餘名額、滿額／過去時間 disabled、Ready-only | 前端符合／系統部分符合：容量由前端示例演算，非即時資料 | TC-BOOK-01：日期邊界；TC-BOOK-02：44 個 15 分鐘時段；TC-BOOK-03：過去／滿額不可選；TC-BOOK-04：剩餘量顯示 |
| FR-08 | M／UC-02 | 每時段最大容量及併發防超賣；完成取件不重開容量 | 舊版完全沒有容量資料或保留流程 | 目前顯示每時段容量 50，並在瀏覽器保存選擇；沒有 5 分鐘 hold、原子確認或多人併發控制 | 部分符合 | TC-BOOK-05：最後一個名額競爭；TC-BOOK-06：5 分鐘 hold 到期；TC-BOOK-07：完成交收後 booked count 不減少 |
| FR-10 | M／UC-04 | 全部 linked parcels 交收後 QR 失效並拒絕重掃 | Confirm Handover 無作用，QR 永遠顯示 | `staff/s06-qr-verification.html`、`assets/js/app.js`：按下完成交收後，把本機 booking 設為 Completed、`qrValid=false`，Customer 顯示 Invalid | 部分符合：缺服務端 token、逐件交收核對、重掃拒絕及 Issue 分支 | TC-QR-03：部分交收保持有效；TC-QR-04：全部交收後失效；TC-QR-05：已用 QR 重掃被拒 |
| FR-11 | M／UC-05 | 發送 Parcel Arrived、Ready、Booking Confirmed、Reminder、Overdue Email | Notifications 頁只有固定三行文字；沒有 Email 服務 | `customer/c10-notifications.html`、`assets/js/app.js`：按 Customer 保存本機通知，支援未讀紅點及預約／取消／改期／完成消息；成功頁只顯示「已發送 Email」 | 部分符合：沒有真實 Email、Reminder 排程、Overdue 發送及 delivery status | TC-NOTIFY-01：五類 Email；TC-NOTIFY-02：失敗重試；TC-NOTIFY-03：站內通知未讀狀態 |
| FR-12 | M／UC-09 | Ready 超過 72 小時自動標記 Overdue | Staff Overdue 頁只列固定 3／5／7 天資料 | `staff/s07-overdue-parcels.html` 仍主要是固定示例，沒有 72 小時計算或自動狀態更新 | 未符合（只有畫面） | TC-OVERDUE-01：Ready+72 小時邊界；TC-OVERDUE-02：時區；TC-OVERDUE-03：Issue／Storage 共存 |
| FR-13 | S／UC-06 | 三角色可選 English、簡體中文、繁體中文 | 只有 English／中文 checkbox，不能區分簡繁，也未套用 | `assets/js/i18n.js`、`assets/js/app.js`：三角色共用語言選擇器，翻譯主要頁面和錯誤訊息 | 前端符合 | TC-I18N-01：三種語言跨頁切換；TC-I18N-02：所有角色頁面翻譯 |
| FR-14 | S／UC-06 | 語言偏好按帳戶保存，套用至 UI、訊息、日期時間及通知 | 沒有保存或翻譯引擎 | 目前以 localStorage 保存瀏覽器偏好；主要 UI、動態預約日期及通知可切換 | 部分符合：不是按帳戶／跨裝置；Email 語言及全部動態資料未證明 | TC-I18N-03：不同帳戶偏好隔離；TC-I18N-04：日期時間與通知格式；TC-I18N-05：跨裝置同步 |
| FR-15 | S／UC-06 | 首次登入偵測瀏覽器語言，無匹配時預設英文 | 無偵測，固定英文 | 目前仍固定英文，除非 localStorage 已有偏好 | 未符合 | TC-I18N-06：`zh-HK`、`zh-CN`、不支援語言 fallback |
| FR-16 | M／UC-07 | Staff 掃描／手輸 tracking number、分配 shelf，記錄 Staff ID／時間戳 | 掃描區與按鈕無作用；Shelf Assignment 與 Check-in 重複；沒有驗證或紀錄 | `staff/s03-parcel-checkin.html`、`s04-shelf-assignment.html`、`assets/js/app.js`：必填驗證、手動輸入、A-01 格式貨架 GUI；仍沒有掃描、保存、去重、Staff ID／時間戳 | 部分符合 | TC-CHECKIN-01：掃描／手輸；TC-CHECKIN-02：重複 tracking；TC-CHECKIN-03：貨架占用；TC-CHECKIN-04：Audit actor／timestamp |
| FR-17 | C／UC-08 | Staff dashboard 顯示每日 booking、top 3 時段及 full slots | Dashboard 只有導覽；Today's Bookings 狀態標籤不可操作 | `staff/s05-todays-bookings.html` 已有 All／Upcoming／In Progress／Completed 篩選，資料按頁面順序顯示；仍缺 No-Show 篩選、真正資料排序、top 3、full slot 數、30 秒更新 | 部分符合（可選需求） | TC-STAFF-BOOK-01：各狀態 filter；TC-STAFF-BOOK-02：時間升／降序；TC-STAFF-BOOK-03：自動更新與空結果 |
| FR-18 | M／UC-09 | Overdue Customer contact/follow-up，紀錄訊息和聯絡次數 | Contact 按鈕無作用；Customer 沒有跟進視窗 | 目前仍沒有 Contact dialog、訊息、次數、兩次後升級或 Customer follow-up | 未符合 | TC-OVERDUE-04：聯絡紀錄；TC-OVERDUE-05：兩次無回覆升級；TC-OVERDUE-06：移倉及釋放 shelf |
| FR-19 | M／UC-04 | Staff／Customer 掃描 parcel barcode；失敗時可手輸 tracking number | QR 頁直接顯示 verified；沒有逐件 barcode／手輸流程 | 目前只有 Staff 的最終 Confirm Handover 會改變本機狀態；沒有逐件掃描、手輸、部分成功或重複掃描處理 | 部分符合 | 逐件掃描；手輸編號測試；重複／錯誤 parcel； |
| FR-20 | S／UC-01 | Email OTP 10 分鐘失效 | 舊版沒有 OTP | 無| 部分符合：計時前端可示範，正式失效必須由服務端後台判定 | 重發使舊碼失效測試 |
| FR-21 | S／UC-13 | Admin 建立／編輯唯一 shelf、slot 及容量／availability | Slot／Shelf 表格固定，所有 CRUD 無作用 | `<table>`沒有任何互動且button| 部分符合 | 唯一 shelf測試；edit／delete shelf/time slot測試；slot CRUD／差capacity不可以為負容量測試；降低容量保留既有 booking測試 |
| FR-22 | M | Scheduled booking 可在寬限期結束前取消／改期；取消撤銷 QR 並釋放 reservation | 沒有 Manage Booking；Home 的按鈕只返回 Book Pickup | `customer/c14-manage-booking.html`：顯示現有 booking，取消／改期均需最終確認；改期成功後才替換舊 booking；取消使本機 QR 無效 | 前端部分符合| 取消確認測試；改期前保留舊 booking測試；其餘測試需要等後台完成包括Expired Qr code無效，取消booking，qr code無效測試 |