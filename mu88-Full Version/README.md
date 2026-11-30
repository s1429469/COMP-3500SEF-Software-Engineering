# MU88 包裹预约取件管理系统后端

[English](README.en.md)

后端使用 Spring Boot 3.5.7、Java 21、Maven 和 Spring JDBC / JdbcTemplate，
数据库使用 Docker 中的 Oracle Database Free。日常启动入口为 `dev.ps1`，
默认访问地址为 http://127.0.0.1:8081/。

已实现账号认证、包裹登记与入库、货架管理、预约预留与确认、手动交接、
逾期处理、异常处理及照片附件、站内通知、邮件队列和管理报表。
原始 HTML、JS、CSS 保持不变，通过后端资源路由和新增适配脚本对接真实接口。

## 目录导航

- [项目结构](#项目结构)
- [首次安装与初始化](#首次安装与初始化)
- [日常运行与打包](#日常运行与打包)
- [数据库与数据维护](#数据库与数据维护)
- [前端接口对接](#前端接口对接)
- [业务流程与规则](#业务流程与规则)
- [邮件与验证码](#邮件与验证码)
- [HTTP 接口](#http-接口)
- [当前功能限制与部署](#当前功能限制与部署)
- [常见问题](#常见问题)

## 项目结构

保持后端和前端的相邻目录关系，后端会读取这些前端文件：

```text
MU88/
├── mu88-backend/
│   ├── README.md
│   ├── pom.xml
│   ├── dev.ps1
│   ├── oracle.ps1
│   ├── mvn.ps1
│   ├── compose.yaml
│   ├── scripts/
│   │   ├── check-oracle.sh
│   │   ├── run-sql.ps1
│   │   └── run-sql.sh
│   ├── sql/
│   └── src/main/
│       ├── java/com/mu88/backend/
│       │   ├── Mu88BackendApplication.java
│       │   ├── business/
│       │   │   ├── controller/
│       │   │   ├── service/
│       │   │   └── repository/
│       │   └── health/
│       └── resources/
│           ├── application.yml
│           ├── application-local.yml
│           └── application-oracle.yml
├── assets/
├── customer/
├── staff/
├── admin/
├── index.html
├── login.html
└── register.html
```

| 文件或目录 | 用途 |
|---|---|
| `dev.ps1` | 设置业务端口，调用 Oracle 配置启动后端；可初始化演示账号密码。 |
| `oracle.ps1` | 初始化本机数据库密码、启动、查看、检查、停止 Oracle，或启动后端。 |
| `mvn.ps1` | 使用项目内 Maven 和依赖缓存，编译、打包或运行应用。 |
| `compose.yaml` | Oracle 镜像、回环端口、密码挂载、健康检查及数据卷配置。 |
| `scripts/` | Oracle 连通检查和 SQL 执行工具。 |
| `sql/` | 数据库建表、演示数据、增量升级及只读检查。 |
| `application.yml` | 公共配置；默认绑定本机、使用 local profile，不自动执行 SQL。 |
| `application-local.yml` | H2 内存数据库配置，仅供基础本地运行，不保存正式业务数据。 |
| `application-oracle.yml` | Oracle 环境变量、连接池、连接时区及定时任务配置。 |
| `.secrets/` | 本机数据库及演示登录密码，不分享、不提交。 |
| `.tools/` | Maven 和依赖缓存，不分享、不提交。 |
| `target/` | 构建产物，不分享、不提交。 |

业务代码按 Controller → Service → Repository 组织。
`InputModels.java` 定义请求对象与参数校验，`BusinessController` 接收 HTTP 请求，
Service 管理权限和业务规则，`BusinessRepository` 使用 JdbcTemplate 执行 SQL。
`@Transactional` 将多步数据库修改作为一个事务提交或回滚。

阅读代码可以从一个查询开始：
`GET /api/parcels → BusinessController → ParcelService.list → BusinessRepository → Oracle`。
预约并发使用数据库事务和行锁处理，不需要手动创建线程。

## 首次安装与初始化

以下步骤用于新机器、新数据库。已有环境直接阅读[日常运行与打包](#日常运行与打包)，
不要重复建表、填充数据或重新生成已有数据库密码。
所有 PowerShell 命令均在 `mu88-backend/` 目录执行。

### 1. 安装运行环境

安装 JDK 21 和 Docker Desktop，Docker 使用 Linux containers。
`mvn.ps1` 优先使用 `JAVA_HOME`；未设置时从 `javac` 路径查找 JDK。

下载项目内 Maven：

```powershell
New-Item -ItemType Directory -Path .tools -Force
Invoke-WebRequest -UseBasicParsing -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.11/apache-maven-3.9.11-bin.zip' -OutFile '.tools\apache-maven-3.9.11-bin.zip'
Expand-Archive -Path '.tools\apache-maven-3.9.11-bin.zip' -DestinationPath '.tools'
```

只需下载一次。首次构建还会联网下载依赖，缓存保存在 `.tools/repository/`。
命令中的 `-ExecutionPolicy Bypass` 只影响当前脚本子进程，不修改系统执行策略。

### 2. 初始化 Oracle

打开 Docker Desktop，确认 Engine running，然后执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 init
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 start
```

`init` 生成两个独立随机密码，不覆盖已有密码。
`start` 拉取镜像、初始化数据库并等待健康检查；首次启动可能需要几分钟，
镜像和数据库需要数 GB 磁盘空间及足够的 Docker 内存。

成功时应显示数据库 healthy，并输出 `USER=MU88`、`PDB=FREEPDB1`
和 `DATABASE_QUERY_OK`。

### 3. 建表与升级

新数据库按下列顺序执行，每份脚本仅执行一次。
02 是可选演示数据；需要下面的三角色演示账号时，保留此步骤且在升级前执行。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\01-create-tables.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\02-seed-demo.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\04-business-upgrade.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\05-character-lengths.sql
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\run-sql.ps1 -SqlFile .\sql\06-issue-attachments.sql
```

数字 03 空缺不影响初始化。应用不会自动建表、执行这些脚本或执行原 `db/` 文件。

### 4. 初始化演示账号并启动

分享包不包含 `.secrets/`。`oracle.ps1 init` 会在组员机器上创建该目录并生成
独立的 Oracle 密码。执行过 02 的新环境，先保存下面的演示登录密码，再初始化账号：

```powershell
$demoPasswordFile = Join-Path (Get-Location).Path '.secrets/demo-login-password.txt'
if (-not (Test-Path -LiteralPath $demoPasswordFile)) {
    [System.IO.File]::WriteAllText($demoPasswordFile, 'Mu88!59061518978FCF71A83F5FC61405EDED')
}
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1 -InitializeDemoAccounts
```

该参数只更新不可登录的演示密码占位标记，不重置已有可用密码。
以下三种角色共用本地演示初始密码：`Mu88!59061518978FCF71A83F5FC61405EDED`。
此密码仅用于本地演示账号，不是 Oracle 数据库密码。
上面的命令保留已有密码文件；已有环境使用该文件中的密码，
修改过网页账号密码后则使用修改后的密码。

| 角色 | 邮箱 |
|---|---|
| 客户 | `student.demo@example.test` |
| 员工 | `staff.demo@example.test` |
| 管理员 | `admin.demo@example.test` |

访问 http://127.0.0.1:8081/，通过 `/login.html` 统一登录。
页面原型中的 `demo1234` 不是后端密码，演示登录密码也不是 Oracle 连接密码。

## 日常运行与打包

### 启动与停止

启动顺序：Docker Desktop → Oracle → 后端。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 start
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1
```

| 地址 | 用途 |
|---|---|
| http://127.0.0.1:8081/ | 页面导航 |
| http://127.0.0.1:8081/login.html | 统一登录 |
| http://127.0.0.1:8081/register.html | 客户注册 |
| http://127.0.0.1:8081/api/health | 应用健康检查 |
| http://127.0.0.1:8081/api/health/database | 实际执行数据库查询 |

数据库检查返回 HTTP 200、`{"status":"UP"}` 表示连接查询成功；
数据库故障返回 HTTP 503、`{"status":"DOWN"}`，不返回连接密码。
连通检查不等于业务表已经初始化。

在后端终端按 Ctrl+C 停止应用。停止 Oracle：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 stop
```

需要其他端口时：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1 -Port 8082
```

此时访问 `http://127.0.0.1:8082/`。端口冲突时脚本显示占用 PID，
不会自动结束其他进程。

### 构建

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\mvn.ps1 package
```

生成 `target/mu88-backend-0.0.1-SNAPSHOT.jar`。
直接使用默认配置运行 JAR 会选择 H2 内存数据库，不能代替 Oracle 业务环境。
日常使用 `dev.ps1`，它会检查 Oracle、加载本机数据库凭据，
选择 oracle profile 并启动应用。JAR 运行时也仍需要相邻的前端文件。

### 环境变量

| 变量 | 用途 |
|---|---|
| `SERVER_PORT` | HTTP 端口；`dev.ps1` 默认设置为 8081，公共配置原默认值为 8080。 |
| `SERVER_ADDRESS` | HTTP 绑定地址，默认 `127.0.0.1`。 |
| `SPRING_PROFILES_ACTIVE` | 数据库配置选择；业务运行使用 `oracle`。 |
| `MU88_DB_URL` | Oracle JDBC 地址，本机为 `jdbc:oracle:thin:@//127.0.0.1:1521/FREEPDB1`。 |
| `MU88_DB_USERNAME`、`MU88_DB_PASSWORD` | Oracle 应用账号与密码；启动脚本自动加载本机配置。 |
| `MU88_TIME_ZONE` | 应用时区，默认香港时区。 |
| `MU88_DB_TIME_ZONE` | Oracle 连接会话时区，默认 `+08:00`。 |
| `MU88_FRONTEND_ROOT` | 前端根目录；未设置时从工作目录及其父目录定位。 |
| `MU88_FRONTEND_ORIGINS` | 跨域允许来源；需要独立前端服务时配置。 |

调整时区时同时设置应用和数据库时区，避免容器 UTC 与本机时间混用。
SMTP 配置见[邮件与验证码](#邮件与验证码)。

## 数据库与数据维护

### 初始化脚本

| 脚本 | 用途 |
|---|---|
| `01-create-tables.sql` | 在空 schema 创建 12 张核心表，包含原 PARCEL 外键分隔符的语法修正。 |
| `02-seed-demo.sql` | 在空表插入共 20 条初始演示记录，包含三角色账号；不是 20 个包裹。 |
| `04-business-upgrade.sql` | 增加会话、验证码、预留、历史关系、联系记录、调查笔记、邮件队列和营业日历。 |
| `05-character-lengths.sql` | 字符串字段按字符计长，支持中文。 |
| `06-issue-attachments.sql` | 增加异常附件表，使用 Oracle BLOB 保存照片。 |
| `inspect.sql` | 只读查询当前用户、PDB 和表名。 |

升级完成后共 23 张表，保留原 12 张表及已有业务数据。
SQL 执行工具只接受后端目录内的文件，使用 MU88 应用账号，不打印连接密码。
Oracle DDL 会隐式提交；脚本中途失败时，先检查已经完成的语句，
不要直接重新执行整份建表或升级脚本。

演示数据中的密码是不可登录的占位标记；二维码不是有效取件凭证，
通知记录不代表真实邮件已发送。历史预约时间只作演示参考，
种子数据不应导入正式环境。

### 连接与检查

Oracle 镜像为社区维护的 `gvenzl/oracle-free:23.26.2-slim`，
包含 Oracle Database Free，不是 Oracle 官方发布的容器镜像。
数据库端口仅绑定 `127.0.0.1:1521`，不向局域网或公网开放。

Oracle SQL Developer 使用：

| 字段 | 值 |
|---|---|
| 连接类型 | Basic |
| 用户名 | `mu88` |
| 密码 | 本机 `.secrets/oracle-app-password.txt` 中的内容 |
| 主机 | `127.0.0.1` |
| 端口 | `1521` |
| 服务名（非 SID） | `FREEPDB1` |

状态、SQL 连通检查和日志：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 status
powershell -NoProfile -ExecutionPolicy Bypass -File .\oracle.ps1 check
docker compose logs --tail 100 oracle
```

首次初始化等待超时，应先检查状态和日志，不要删除数据卷重试。
分享日志前检查敏感信息。不要使用 SYS 或 SYSTEM 作为后端业务账号。

### 密码与数据保留

| 本机文件 | 用途 |
|---|---|
| `.secrets/oracle-admin-password.txt` | Oracle 管理员初始化密码。 |
| `.secrets/oracle-app-password.txt` | MU88 数据库连接密码。 |
| `.secrets/demo-login-password.txt` | 演示网页账号初始密码。 |

Compose secrets 是只读挂载的普通本机文件，不是加密存储；
应限制文件访问权限并避免共享目录同步。
已有数据库不要删除 `.secrets`，修改文件不会自动修改数据库内的密码。
更改数据库密码需要同时更新数据库账号和本机配置。

数据保存在 Docker 的 `mu88_oracle-data` 卷中。
停止后再次 `start` 会继续使用原数据卷；
`docker compose down -v` 会删除数据库数据，不用于日常停止。
数据卷不替代备份，应另行安排备份和恢复验证。

分享源码时排除 `.secrets/`、`.tools/`、`target/`、`src/test/`、
本机配置、日志和数据库备份。每位组员在自己的机器生成密码并初始化 Oracle，
源码包不包含原开发机的数据库记录。

## 前端接口对接

### 文件与加载机制

保留根目录和三角色原 HTML，以及 `auth.js`、`grid-picker.js`、
`customer-menu.js`、`demo.js`、`main.js` 和 `common.css`。
后端直接读取磁盘 HTML，通过资源路由加载新增接口脚本：

| 请求或文件 | 行为 |
|---|---|
| `/assets/js/demo.js` | HTTP 响应返回 `api.js`，保留磁盘原 `demo.js`。 |
| `/assets/js/auth.js` | HTTP 响应拼接原 `auth.js` 与新增 `auth-api.js`。 |
| `api.js` | 公共请求、令牌和角色模块加载。 |
| `customer-api.js`、`staff-api.js`、`admin-api.js` | 对应角色的业务接口适配。 |
| `frontend-update.js` | 在角色模块之后加载，绑定新版页面控件。 |
| `api.css` | 新增接口提示和动态控件样式。 |

适配脚本通过捕获事件阻止原型模拟提交，使用原页面控件。
必须通过后端 HTTP 地址访问；双击 HTML 或普通静态服务器会运行前端原型。

### 页面对应关系

原 C01、S01、A01 登录页会跳转到 `/login.html`；
S04 跳转到新版 S03 入库页面，注册入口为 `/register.html`。

| 页面 | 接口行为 |
|---|---|
| A07 货架管理 | 生成缺失网格位置、封锁或开放；每个新位置容量为 1，保留原货架、占用和封锁状态。 |
| A06 时段管理 | 新增、修改十五分钟时段；停用保留已有预约。 |
| C05 登记运单、S03 入库 | 客户登记，员工确认相同运单并分配真实货架。 |
| C06 预约 | 选择 Ready 包裹和时段，创建五分钟预留，再正式确认。 |
| C07 预约确认页 | 当前保持静态，不读取实时预约数据。 |
| C14 Manage Booking | 查看真实预约、取消、改期；改期失败保留原预约。 |
| C12、S10、A08 设置 | 调用真实修改密码接口；员工和管理员语言偏好写入数据库。 |

货架复用原 `grid-picker.js` 的网格、图例和单元格，
未生成标准布局时保持原默认 6×5。旧位置如 `A-1-01`
通过响应字段 `gridCode=A-01` 映射到网格，同时保留真实货架 ID、
数据库编号、容量和已有包裹。生成网格时复用旧位置，不创建重复货架。
存有包裹、封锁或停用的位置显示 Occupied；未配置的格子不能提交上架。

修改密码复用原三字段弹窗：当前密码、新密码、确认密码。
员工姓名、邮箱、电话仍在原文本位置显示，保存按钮写入语言设置。
不额外加入货架按钮、菜单或改写原布局样式。
注册使用真实验证码接口，原型固定验证码不会自动通过。

## 业务流程与规则

### 推荐联调流程

1. 管理员新增有容量的货架，以及明天的十五分钟时段。
2. 客户登记新运单号，状态显示 Awaiting Arrival。
3. 员工登记相同运单号，复用记录并上架，状态变为 Ready。
4. 客户选择包裹和时段，预留五分钟，再确认预约。
5. 在 C14 查看预约，检查取消和改期；取消释放包裹和时段名额，保留历史。
6. 到预约开始时间后，员工进入 Manual Pickup，填写预约 ID 和客户邮箱。
7. 客户或员工输入运单号确认交接；包裹变为 Released，货架数量减少。
8. 如有异常，在交接前报告；员工记录调查和结果，确认已沟通后关闭。
9. 管理员查看审计日志与统计，导出 CSV。

### 认证与数据权限

- 客户身份来自 Bearer Token 对应的数据库会话，不信任前端传入的操作人或客户身份。
- 登录令牌保存在当前标签页的 sessionStorage，按角色分开；会话有效期八小时。
- 注销或修改密码会撤销对应会话；连续三次登录失败锁定十五分钟。
- 密码至少八个字符，使用 PBKDF2-HMAC-SHA256 和随机盐。
- 客户仅能访问所属包裹、预约、通知和异常；员工、管理员按接口角色权限操作。

### 包裹与货架

- 同一运单号仅有一条记录。Unmatched 用 `customerId` 为空表示，
  与 Registered/Ready 分开，可先上架后匹配客户。
- 货架数量通过事务维护，不得超容量；退役前必须清空。
- 货架不可用会阻止新的上架和预约，不破坏已有预约。
- `readyAt` 仅在首次 Ready 时写入；超过七十二小时未交接，标记逾期。
- 两次无回应的联系后允许移库；已有客户回应或有效预约时不允许移库。

### 预约与取件

- 一次预约无论包含多少包裹，都只占一个时段名额。
- 时段和包裹预留使用事务与行锁，确认时再次校验；预留有效期五分钟。
- 取件窗口从时段开始到结束后十五分钟，十五分钟时段对应三十分钟窗口。
- 未来预约不能提前开始，超过窗口不能取件，完成预约不能再次交接。
- 完成或过期预约不释放该时段的 `bookedCount`；取消或改期才释放。
- 容量调低至小于已预约数量时保留原预约，停止新预约。
- 包裹状态历史和 `BOOKING_PARCEL` 关系保留，取消或过期不删除预约历史。

### 异常与通知

- 有异常时阻止正常交接。损坏包裹可记录客户同意后交接，调查仍保持开启。
- 调查进度不等于解决；须记录结果并确认已与客户沟通后，才能关闭异常。
- 附件支持 PNG/JPEG，每张最多 2 MB，每个异常最多十张，保存于 Oracle BLOB；
  上传和下载均验证权限，不接受 SVG 或可执行附件。
- 未配置营业日历时，按周一至周五计算七个工作日；可配置节假日。

## 邮件与验证码

未配置 SMTP 时，站内通知和邮件队列正常保存，但不会真实发送邮件，
新客户无法收取注册验证码；演示账号可用于本地联调。
验证码不会通过接口响应或日志返回。

在启动程序的 PowerShell 窗口设置邮箱服务商参数：

```powershell
$env:MU88_SMTP_HOST = 'smtp.example.com'
$env:MU88_SMTP_PORT = '587'
$env:MU88_SMTP_USERNAME = 'your-mailbox@example.com'
$env:MU88_SMTP_PASSWORD = 'your-mail-provider-app-password'
$env:MU88_SMTP_FROM = 'your-mailbox@example.com'
$env:MU88_SMTP_AUTH = 'true'
$env:MU88_SMTP_TLS = 'true'
powershell -NoProfile -ExecutionPolicy Bypass -File .\dev.ps1
```

以上为示例，必须替换为真实服务配置。密码不提交 Git，不截图或发到聊天。

验证码十分钟有效，最多五次错误，每分钟最多申请一次。
邮件每三十秒处理一批，失败重试，五次后标记 Failed。
管理员仅查询队列发送状态，不通过 API 查看含验证码的正文。

业务提交与 SMTP 调用分离，邮件失败不会删除预约。
邮件投递采用至少一次语义，极端进程崩溃可能导致重复邮件。
通知 `sentAt` 表示站内通知生成时间，真实邮件发送时间以 `MAIL_QUEUE.sentAt` 为准。

## HTTP 接口

基础地址：`http://127.0.0.1:8081/api`。
下表路径均省略 `/api` 前缀。
除健康检查、验证码、注册和登录外，请求必须携带登录令牌。
JSON 正文使用 `application/json`；附件上传使用 `multipart/form-data`。

```http
Authorization: Bearer <登录响应中的 token>
Content-Type: application/json
```

登录返回 `{token,user}`；列表直接返回 JSON 数组，
数据库字段名通常为大写。失败返回 `{message}`。
所有操作身份从令牌确定，不允许请求指定操作人。

| HTTP 状态 | 含义 |
|---|---|
| 400 | 输入错误 |
| 401 | 未登录或令牌无效 |
| 403 | 无权限 |
| 404 | 记录不存在或不属于当前客户 |
| 409 | 状态冲突 |
| 423 | 登录锁定 |
| 503 | 数据库故障 |

### 健康检查

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/health` | 应用运行状态。 |
| GET | `/health/database` | 执行 `SELECT 1 FROM DUAL` 检查数据库。 |

### 账号

| 方法 | 路径 | 请求正文 |
|---|---|---|
| POST | `/auth/code` | `email` |
| POST | `/auth/register` | `email, code, password, name, studentId` |
| POST | `/auth/login` | `email, password, language`（language 可选） |
| POST | `/auth/logout` | 无 |
| GET | `/me` | 无 |
| PUT | `/me` | `name, phone, language` |
| PUT | `/me/password` | `oldPassword, newPassword` |
| POST | `/admin/staff` | `email, password, name, staffNumber` |

`language` 为 `en`、`zh-CN`、`zh-TW`。
客户通过邮件验证码注册，不提供管理员自注册接口，新增员工仅允许管理员操作。

### 包裹与通知

| 方法 | 路径 | 参数或说明 |
|---|---|---|
| GET | `/parcels` | 查询参数：`tracking, customerId, history, overdue`；客户强制只看自己的数据。 |
| GET | `/parcels/{id}` | 详情，包含 `history` 和 `contacts`。 |
| POST | `/parcels/tracking` | 客户：`trackingNumber, sender, description`；后两项可选。 |
| POST | `/staff/parcels/intake` | 员工：`trackingNumber, sender, description`。 |
| PUT | `/staff/parcels/{id}/shelf` | 员工：`shelfId`。 |
| POST | `/staff/parcels/{id}/contacts` | 员工：`message, responded`。 |
| POST | `/staff/parcels/{id}/storage` | 员工或管理员：`location`。 |
| GET | `/notifications` | 客户站内通知。 |

`history=true` 返回 Released 包裹，`overdue=true` 返回未交接逾期包裹。
工作人员查询可使用 `customerId`；客户传入该参数不会改变自身数据访问范围。

### 预约与手动交接

| 方法 | 路径 | 参数或说明 |
|---|---|---|
| GET | `/slots` | 查询：`date=YYYY-MM-DD, days=1..7`；默认今天起七天。 |
| POST | `/bookings/holds` | 客户：`slotId, parcelIds` 数组。 |
| DELETE | `/bookings/holds/{holdId}` | 客户释放自己的预留。 |
| POST | `/bookings` | 客户：`holdId`。 |
| GET | `/bookings` | 查询：`date, status`；客户只看自己的预约。 |
| GET | `/staff/bookings/slots` | 员工按 `date, status` 分组查看时段、数量、客户姓名缩写及预约编号。 |
| GET | `/bookings/{id}` | 预约详情及全部历史关联包裹。 |
| GET | `/bookings/{id}/qr` | 预约取件二维码，返回 PNG 图片。 |
| POST | `/bookings/{id}/cancel` | 取消 Scheduled 预约。 |
| PUT | `/bookings/{id}/slot` | 客户：`slotId`。 |
| POST | `/staff/bookings/{id}/start` | 员工核实客户身份后提交 `email`。 |
| POST | `/bookings/{id}/handover` | 客户或员工：`trackingNumber`。 |

创建预留：

```json
{"slotId":3,"parcelIds":[4,5]}
```

返回 `holdId` 和 `expiresInSeconds=300`，确认预约提交：

```json
{"holdId":"上一步返回的预留编号"}
```

二维码由 `GET /bookings/{id}/qr` 生成；二维码和条形码识别由前端摄像头扫码完成（ZXing）。
过期预约自动更新为 Expired；列表查询 `status=No-Show` 时查询 Expired 状态。

### 异常与附件

| 方法 | 路径 | 参数或说明 |
|---|---|---|
| GET | `/issues` | 客户只看所属包裹异常。 |
| GET | `/issues/{id}` | 详情及调查笔记。 |
| POST | `/issues` | 客户或员工：`parcelId, type, description, evidence`；evidence 可选。 |
| POST | `/issues/{id}/attachments` | 客户或员工：multipart 的 `file` 字段，PNG/JPEG 最多 2 MB。 |
| GET | `/issues/{id}/attachments/{attachmentId}` | 校验权限后下载照片。 |
| POST | `/staff/issues/{id}/notes` | 员工：`message, evidence`；evidence 可选。 |
| POST | `/staff/issues/{id}/resolve` | 员工：`outcome`。 |
| POST | `/staff/issues/{id}/communicate` | 员工确认已沟通结果，并排队邮件副本。 |
| POST | `/staff/issues/{id}/close` | 员工关闭已解决且已沟通的异常。 |
| POST | `/staff/issues/{id}/accept-damage` | 员工：`decision`，记录客户同意交接损坏包裹。 |

`type` 为 `Missing`、`Damaged`、`Wrong parcel`、`Other`。
报告必须在有效取件流程内、交接确认前进行。
`evidence` 是文本记录或引用；照片通过附件接口另行上传。

### 管理与报表

| 方法 | 路径 | 参数或说明 |
|---|---|---|
| GET | `/shelves` | 货架列表。 |
| POST | `/admin/shelves` | `location, capacity, available`。 |
| POST | `/admin/shelves/layout` | `cols`（1–26）、`rows`（1–9），生成 A-01 格式缺失位置；新位置容量为 1，保留已有记录和状态。 |
| PUT | `/admin/shelves/{id}` | `location, capacity, available`。 |
| DELETE | `/admin/shelves/{id}` | 退役空货架，不物理删除历史。 |
| POST | `/admin/slots` | `date, startTime, endTime, capacity, available`。 |
| POST | `/admin/slots/unlock` | `date` 必填；解锁当天全部时段，缺失时段自动补建。 |
| PUT | `/admin/slots/{id}` | 同上，已有预约的时段不能修改时间。 |
| DELETE | `/admin/slots/{id}` | 停用，保留已有预约。 |
| PUT | `/admin/calendar` | `date, working`。 |
| GET | `/admin/logs` | 查询：`from, to, actor, parcelId, action`。 |
| GET | `/admin/logs.csv` | 同样筛选条件，下载 CSV。 |
| GET | `/admin/summary` | `from, to` 必填，最多三十二天。 |
| GET | `/admin/metrics` | 热门时段、员工操作计数、当前进程运行时长。 |
| GET | `/staff/dashboard` | 员工统计。 |
| GET | `/admin/mail` | 邮件队列状态，不返回邮件正文。 |

时段请求示例，日期替换为实际服务日期：

```json
{"date":"2026-11-09","startTime":"10:00","endTime":"10:15","capacity":5,"available":true}
```

`available`、`working`、`responded` 为 JSON 布尔值，不是字符串。
本节 `/admin/` 路径仅管理员可调用。
CSV 包含普通公式注入防护；数据库异常不返回 SQL、连接信息或密码。

## 当前功能限制与部署

当前是本地业务版本，仍需团队完整验收：

- C07 保持静态，真实预约操作使用 C14。
- 二维码由后端生成（`GET /bookings/{id}/qr`），二维码和条形码由前端摄像头扫码识别（ZXing）；
  扫码依赖 HTTPS 或 localhost 安全上下文及摄像头权限。
- 当前交接支持扫码，或员工核对预约与客户邮箱后手动输入运单号确认。
- OAuth 登录尚未实现。
- 真实 SMTP 发送与收件流程尚待配置和验收。
- 已保存语言偏好，并翻译主要操作按钮和通知标题；
  全部字段、业务错误及日期格式的完整国际化尚未完成。
- 员工指标是操作计数；没有班次和工时数据，不能提供可信的利用率百分比。
- `uptimeSeconds` 是当前进程运行时长，不代表长期可用率。
- 二十用户压测、Safari 兼容及完整业务验收尚未完成，
  不代表已经满足全部 SRS 非功能指标。

公网部署尚未实现，后续需要后端 Dockerfile、部署专用 Compose、Nginx 和 HTTPS。
部署时检查镜像更新、来源及 Oracle 许可适用条件。
数据库通过 Docker 私有网络连接 `oracle:1521`，不发布数据库主机端口；
只开放 Nginx 的 80/443，后端端口不直接向公网开放。

数据库和后端使用的网络仍需允许后端访问邮件服务。
服务器应生成独立密码或使用秘密管理服务，不复制本机 `.secrets`；
配置备份、恢复验证、资源限制、日志管理和镜像更新，
并完成认证、角色权限、数据隔离及接口保护验证后再上线。
新服务器通过迁移脚本建表，已有数据通过备份导入，镜像不包含业务数据。

## 常见问题

| 现象 | 处理 |
|---|---|
| `Project Maven is missing` | 按首次安装步骤下载并解压 Maven 到 `.tools/`。 |
| 找不到 `javac` 或 Java 版本不符 | 安装 JDK 21，检查 `JAVA_HOME` 和 PATH。 |
| Docker 命令失败 | 先启动 Docker Desktop，确认 Linux containers 和 Engine running。 |
| Oracle 首次启动超时 | 查看 `oracle.ps1 status` 和容器日志，保留数据卷。 |
| 8081 被占用 | 在原程序终端停止服务，或通过 `dev.ps1 -Port` 使用其他空闲端口。 |
| 健康检查为 UP，但业务请求失败 | 检查是否使用 Oracle profile，以及 01、04、05、06 是否已完成。 |
| 页面只有静态示例 | 使用后端 HTTP 地址，检查前端目录关系，避免直接双击 HTML。 |
| 演示账号不能登录 | 确认已执行 02 和账号初始化；使用本机演示密码或修改后的密码。 |
| 收不到注册验证码 | 配置真实 SMTP 并检查邮件队列状态；原型固定验证码不会通过。 |
| 重启后数据库数据仍存在 | 数据保存在 Docker 数据卷中，属于正常行为。 |
