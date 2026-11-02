# MU88 Parcel 前端测试问题汇总

**整理日期：2026年11月1日**

本报告合并我原先记录的问题与当前网页复核结果，仅检查无需后端即可实现的页面、输入控件、提示和导航。

**依据：** SRS matirx.md（需求追踪矩阵）、Function_Idea.xlsx，以及《修改后的html文档说明问题点.docx》。  
**当前网站：** https://testingparcel.pages.dev/login

| 编号 | 页面 | 问题 | 依据 |
| :--- | :--- | :--- | :--- |
| FE-01 | C-03 My Parcels | 缺少运单号搜索入口 | SRS FR-06 |
| FE-02 | C-06 Book Pickup | 缺少时段繁忙程度标签 | Function_Idea FN-006 |
| FE-03 | C-11 Feedback / Issue Report | 提交后缺少明确结果提示 | Function_Idea FN-015（反馈功能）；结果提示为交互改进项 |
| FE-04 | C-12 Settings | 缺少个人资料编辑入口 | Function_Idea FN-016（Client） |
| FE-05 | S-06 QR Verification | 缺少逐件交收输入界面 | SRS FR-19 |
| FE-06 | S-07 Overdue Parcels | Contact未打开联系窗口 | SRS FR-18 |
| FE-07 | C-04 Parcel Detail / S-07 Overdue Parcels | 货架编号格式未统一 | SRS矩阵§2.3及FR-16A |

---

## 处理与复测

UI/UX Design依据Function_Idea及已确认SRS补齐交互设计；不清楚的规则先与Requirements Engineering确认，再交前端修改。我按确认后的设计复测并记录结果。

原记录中的布局过宽、重复时段提示尚不足以判定失败：前者需记录具体窗口尺寸和遮挡／溢出，后者需确认该日期是否已有同一时段。暂不计入已确认问题。

---

## 问题详情

### FE-01 缺少运单号搜索入口
**C-03 My Parcels  |  SRS FR-06**

* **操作：** 打开我的包裹页面。
* **观察：** 当前页面只有包裹列表，没有搜索框或搜索按钮。
* **修改建议：** 增加运单号输入及搜索入口，可先用模拟数据展示结果；真实查询不在本阶段验证。
![C-03 My Parcels](01-parcels.png)
---

### FE-02 缺少时段繁忙程度标签
**C-06 Book Pickup  |  Function_Idea FN-006**

* **操作：** 打开预约页，点击Choose time slot。
* **观察：** 时段显示剩余名额或Unavailable，但未显示Quiet、Moderate、Busy、Full繁忙程度。
* **修改建议：** 补充繁忙程度标签及对应样式，先用模拟状态验证显示。
![C-06 Book Pickup](04-slots.png)
---

### FE-03 提交后缺少明确结果提示
**C-11 Feedback / Issue Report  |  Function_Idea FN-015（反馈功能）；结果提示为交互改进项**

* **操作：** 选择问题类型，填写描述并点击提交报告。
* **观察：** 原测试记录：点击提交后直接回到包裹详情，没有明确的提交结果提示。本次未重新提交，需按当前版本复测。
* **修改建议：** 补充清晰的操作结果反馈；未接入后端时应标明模拟提交，不宣称真实保存成功。返回详情页本身不属于错误。
![C-11 Feedback](02-detail.png)
---

### FE-04 缺少个人资料编辑入口
**C-12 Settings  |  Function_Idea FN-016（Client）**

* **操作：** 打开住户Settings页面。
* **观察：** 仅显示学号、邮箱及修改密码等入口，没有姓名、电话或个人资料编辑操作。
* **修改建议：** 补充姓名、邮箱、电话的编辑表单或弹窗。本阶段只检查输入与提示，不测试实际保存。语言入口重复仅属布局建议。
![C-12 Settings](03-settings.png)
---

### FE-05 缺少逐件交收输入界面
**S-06 QR Verification  |  SRS FR-19**

* **操作：** 打开QR Verification页面。
* **观察：** 页面仅有扫码占位、验证结果及Confirm Handover，缺少逐件运单号输入及逐件处理结果区域。
* **修改建议：** 补充逐件手动输入运单号、结果提示和完成状态展示；真实扫描与验证留待集成测试。
![S-06 QR Verification](06-qr-verification.png)
---

### FE-06 Contact未打开联系窗口
**S-07 Overdue Parcels  |  SRS FR-18**

* **操作：** 点击第一件逾期包裹的Contact按钮。
* **观察：** 点击后页面无变化，没有联系弹窗、消息输入和联系次数／历史展示区域。
* **修改建议：** 补充联系窗口及输入控件，使用模拟记录展示次数和历史；暂不测试真实发送或记录保存。
![S-07 Overdue Parcels](05-overdue.png)
---

### FE-07 货架编号格式未统一
**C-04 Parcel Detail / S-07 Overdue Parcels  |  SRS矩阵2.3及FR-16A**

* **操作：** 对照包裹详情、逾期包裹与新版货架格式。
* **观察：** 详情显示A05，逾期页显示A-3-12等旧格式；新版要求示例为A-01。
* **修改建议：** 将前端示例和显示格式统一为字母、连字符、两位数字，如A-01。不涉及真实位置匹配测试。
![C-04 Parcel Detail](08-detail.png)
* **说明：** 逾期页的旧格式A-3-12等，另见FE-06截图。