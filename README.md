# Arkon Health Assessment — 智能健康与运动评估系统

[![CI](https://github.com/NelxJoe306/arkon-health-assessment/actions/workflows/ci.yml/badge.svg)](https://github.com/NelxJoe306/arkon-health-assessment/actions/workflows/ci.yml)

> 睿迄科技（Arkon Tech）全栈工程挑战交付项目：基于 **Next.js 15 (App Router) + TypeScript + Prisma 6 + PostgreSQL 16 + Tailwind CSS v4 + Framer Motion + Vitest** 构建的在线健康评估、安全热量/护关节训练计划生成与多渠道模拟支付闭环系统。

---

## 1. 产品设计取舍与竞品拆解

在方案设计前，我们深度体验了竞品 **BetterMe (`flow=2117`)** 的转化漏斗，识别出其核心体验痛点，并参考 **Headspace** 的暖奶油非临床视觉语言进行了克制重构：

| 维度 | 竞品痛点（BetterMe `flow=2117`） | 本项目设计取舍（Headspace-Inspired） |
| :--- | :--- | :--- |
| **首屏与漏斗长度** | 40+ 屏冗长问卷，用户未见任何价值先被强迫连续作答，中途流失率极高 | **价值先行首页 + 4 步极简测评**：首页直接预览「今日护关节轻跟练」与「免费概览 vs 会员完整报告」样板，主 CTA 进入仅 4 步的结构化测评 |
| **情绪与视觉基调** | 高饱和警示色、制造身材焦虑的对比图与倒计时压迫感 | **暖奶油非临床体系（`#F9F4F2` / `#2D2C2B` / `#FF7E1D` / `#0061EF`）**：原创内联有机矢量插画（零外链破图），所有数值采用 `tabular-nums` 等宽对齐 |
| **安全边界表达** | 极端输入直接报错或无保护给出过低热量 | 取消恐吓式熔断，改为温和 `NORMAL / CAUTION` 分级：热量安全下限钳位（女 ≥1200 / 男 ≥1500 / 中性 ≥1350 kcal）、周速率封顶（减脂 ≤0.75 kg/周、增肌 ≤0.40 kg/周）、目标 BMI < 18.5 自动安全钳位并柔和说明 |
| **订阅与支付体验** | 假倒计时、隐藏续费条款、单一渠道 | **透明三渠道模拟支付抽屉**：明示演示环境调用 `POST /pay` 不扣费，支持 **微信支付 (`wechat`) / 支付宝 (`alipay`) / 通用信用卡 (`credit_card`)**，内置 `idempotencyKey` 幂等保护 |

---

## 2. 线上演示与预置测试会话

- **线上预览首页**：https://arkon-health-assessment-skwe.vercel.app/
- **4 步在线测评**：https://arkon-health-assessment-skwe.vercel.app/assess （或全新免费会话：https://arkon-health-assessment-skwe.vercel.app/assess?fresh=1）
- **GitHub 仓库**：https://github.com/NelxJoe306/arkon-health-assessment

项目通过 `prisma/seed.ts` 预置了两个**永不过期**的固定演示会话，便于评审直接对比「免费脱敏态」与「会员解锁态」：

| 演示身份 | `sessionId` | 预设状态 | 线上直达链接 |
| :--- | :--- | :--- | :--- |
| **付费会员演示（永不过期）** | `11111111-1111-4111-8111-111111111111` | 完整 4 步测评 + `ACTIVE` 订阅（`wechat` 支付，有效期至 `2099-12-31T23:59:59.000Z`） | https://arkon-health-assessment-skwe.vercel.app/result/11111111-1111-4111-8111-111111111111 |
| **免费用户演示（未付费）** | `22222222-2222-4222-8222-222222222222` | 完整 4 步测评、无有效订阅，可直接体验免费脱敏结果与三渠道模拟解锁 | https://arkon-health-assessment-skwe.vercel.app/result/22222222-2222-4222-8222-222222222222 |

---

## 3. 数据库架构（PostgreSQL 16 + Prisma）

系统由 **6 张核心表** 构成，严格遵循「单步独立行写入防并发冲突」「不可变测评快照支持回改重算」「1:N 订阅生命周期历史 + PG 部分唯一索引」三大工程原则：

```mermaid
erDiagram
    users ||--o{ assessment_sessions : "owns (1:N)"
    users ||--o{ subscriptions : "has lifecycle (1:N)"
    assessment_sessions ||--o{ assessment_step_responses : "stores steps (1:4)"
    assessment_sessions ||--o{ health_assessments : "snapshots (1:N)"
    assessment_sessions }o--o| health_assessments : "latest_assessment_id"
    assessment_sessions ||--o{ payment_events : "records (1:N)"
    subscriptions ||--o{ payment_events : "linked (1:N)"

    users {
        uuid id PK
        varchar email UK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }

    assessment_sessions {
        uuid id PK
        uuid user_id FK
        enum status "IN_PROGRESS | COMPLETED"
        enum current_step "profile | body_metrics | activity_safety | confirm"
        uuid latest_assessment_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }

    assessment_step_responses {
        uuid id PK
        uuid session_id FK "UNIQUE(session_id, step_key)"
        enum step_key "UNIQUE(session_id, step_key)"
        jsonb payload "normalized metric values"
        int version "per-step optimistic lock"
        int client_seq "out-of-order packet guard"
        timestamptz updated_at
    }

    health_assessments {
        uuid id PK
        uuid session_id FK
        varchar algorithm_version
        varchar input_hash "SHA-256 idempotent key"
        enum safety_status "NORMAL | CAUTION"
        jsonb input_snapshot
        jsonb result_payload
        timestamptz created_at
    }

    subscriptions {
        uuid id PK
        uuid user_id FK
        enum plan_code "trial_1w | monthly_4w | quarterly_12w"
        enum status "ACTIVE | EXPIRED | CANCELLED"
        timestamptz started_at
        timestamptz expires_at
    }

    payment_events {
        uuid id PK
        uuid session_id FK
        uuid subscription_id FK "nullable"
        varchar idempotency_key UK
        enum payment_method "wechat | alipay | credit_card"
        enum plan_code
        int amount_cents
        varchar currency
        enum status "SUCCEEDED | FAILED"
        timestamptz created_at
    }
```

### 关键数据库约束说明
- **PostgreSQL 部分唯一索引**：在 `prisma/migrations/20261221000000_init/migration.sql` 中显式创建：
  ```sql
  CREATE UNIQUE INDEX uniq_active_sub_per_user
    ON subscriptions(user_id)
    WHERE status = 'ACTIVE';
  ```
  既保留用户历史过期/取消订阅的 `1:N` 审计记录，又在数据库内核层保证同一用户至多存在 1 条 `ACTIVE` 订阅。
- **无 `draft_payload` 冗余列**：`assessment_sessions` 不保存整包草稿，每步独立落库 `assessment_step_responses` 并通过 `UNIQUE(session_id, step_key)` + `version` 乐观锁实现多步并行保存零冲突。

---

## 4. API 文档与可重放 cURL 示例

完整 Postman v2.1 集合位于：[`docs/arkon-health-assessment.postman_collection.json`](./docs/arkon-health-assessment.postman_collection.json)

| 接口 | 方法 | 说明 |
| :--- | :--- | :--- |
| `/api/v1/health` | `GET` | 数据库连通性健康检查 |
| `/api/v1/sessions` | `POST` | 创建匿名用户与测评会话，种下 `arkon_session_id`（`HttpOnly; SameSite=Lax`）Cookie |
| `/api/v1/sessions/:sessionId` | `GET` | 拉取完整会话状态、4 步数据、各步 `version`、`isStale` 与 `subscriptionStatus` |
| `/api/v1/sessions/:sessionId/steps/:stepKey` | `PATCH` | 单步 upsert + Zod `.strict()` 校验 + `expectedVersion` 乐观锁（冲突返 `409`）+ `clientSeq` 防旧包覆盖 |
| `/api/v1/sessions/:sessionId/steps/:stepKey` | `DELETE` | 撤销单步已保存数据 |
| `/api/v1/sessions/:sessionId/submit` | `POST` | 校验核心 3 步齐全（缺步返 `422` + `missingSteps`），`input_hash` 命中最新快照幂等返 `200`，否则新建不可变快照返 `201` |
| `/api/v1/sessions/:sessionId/result` | `GET` | 实时查库权威订阅状态（`ACTIVE && expires_at > NOW()`），严格白名单返回免费脱敏 DTO 或会员完整 DTO（`Cache-Control: no-store`） |
| `/pay`（别名 `/api/v1/pay`） | `POST` | 模拟支付（支持 `wechat` / `alipay` / `credit_card`），支持 `idempotencyKey` 幂等、无 key 已有有效订阅短路返 `200`、以及可选 HMAC-SHA256 验签 |

### 安全与防越权说明
- **Cookie 跨会话防越权 + Demo 白名单**：浏览器请求携带 `arkon_session_id`（`HttpOnly; SameSite=Lax`）Cookie 时，服务端 `assertSessionAccess` 会校验 Cookie 与目标 `sessionId` 一致，不一致直接返回 `403 Forbidden (SESSION_FORBIDDEN)`；同时显式放行预置的两个演示会话（`1111...` / `2222...`）以及不带 Cookie 的无状态 cURL/Postman API 评审调用。
- **服务端权威鉴权与物理脱敏**：`GET /api/v1/sessions/:sessionId/result` 仅信任数据库实时订阅状态（`ACTIVE && expires_at > NOW()`），忽略一切伪造查询参数或请求头；非会员 DTO 通过严格白名单构造，物理不含任何付费字段。
- **支付幂等与请求守卫**：跨会话复用同一 `idempotencyKey` 返回 `409 IDEMPOTENCY_KEY_CONFLICT`；非空请求体强制 `application/json`（否则 `415`）且体积 ≤ 64KB（超限 `413`）；支持通过 `REQUIRE_PAYMENT_SIGNATURE=true` 开启 HMAC-SHA256 验签。

### 端到端可重放 cURL 示例

```bash
# 线上公网地址（本地联调可改为 http://localhost:3000）
BASE_URL="https://arkon-health-assessment-skwe.vercel.app"

# 1. 创建会话（返回 sessionId 并种 HttpOnly Cookie）
SESSION_ID=$(curl -s -X POST "$BASE_URL/api/v1/sessions" | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).sessionId)")
echo "SESSION_ID=$SESSION_ID"

# 2. 分步保存：profile / body_metrics / activity_safety
curl -s -X PATCH "$BASE_URL/api/v1/sessions/$SESSION_ID/steps/profile" \
  -H "Content-Type: application/json" \
  -d '{"payload":{"gender":"female","goal":"lose_weight"},"expectedVersion":0,"clientSeq":1}'

curl -s -X PATCH "$BASE_URL/api/v1/sessions/$SESSION_ID/steps/body_metrics" \
  -H "Content-Type: application/json" \
  -d '{"payload":{"unitSystem":"metric","age":29,"heightCm":165,"weightKg":66,"targetWeightKg":58},"expectedVersion":0,"clientSeq":2}'

curl -s -X PATCH "$BASE_URL/api/v1/sessions/$SESSION_ID/steps/activity_safety" \
  -H "Content-Type: application/json" \
  -d '{"payload":{"activityFrequency":"light_1_2","workoutEnvironment":"home","sensitivities":["knee"]},"expectedVersion":0,"clientSeq":3}'

# 3. 进度恢复
curl -s "$BASE_URL/api/v1/sessions/$SESSION_ID"

# 4. 提交计算（首次 201，未改动重复提交 200 复用快照）
curl -s -X POST "$BASE_URL/api/v1/sessions/$SESSION_ID/submit"

# 5. 非会员获取结果（刻意附带伪造 ?paid=true 与 x-subscription: active 演示防护效果：
#    服务端会忽略伪造参数，预期仍返回 tier="FREE", locked=true，且物理不含 nutrition/timeline/forecastCurve/exercisePlan）
curl -s "$BASE_URL/api/v1/sessions/$SESSION_ID/result?paid=true" -H "x-subscription: active"

# 6. 模拟支付（支持 wechat / alipay / credit_card）
IDEM_KEY="demo-order-$(date +%s)"
curl -s -X POST "$BASE_URL/pay" \
  -H "Content-Type: application/json" \
  -d "{\"sessionId\":\"$SESSION_ID\",\"planCode\":\"monthly_4w\",\"paymentMethod\":\"wechat\",\"idempotencyKey\":\"$IDEM_KEY\"}"

# 6b. 幂等重放（同 idempotencyKey 返回 200 且 idempotentReplay: true，不叠加有效期）
curl -s -X POST "$BASE_URL/pay" \
  -H "Content-Type: application/json" \
  -d "{\"sessionId\":\"$SESSION_ID\",\"planCode\":\"monthly_4w\",\"paymentMethod\":\"wechat\",\"idempotencyKey\":\"$IDEM_KEY\"}"

# 6c. 支付宝 / 通用信用卡调用示例
# {"sessionId":"<SESSION_ID>","planCode":"trial_1w","paymentMethod":"alipay","idempotencyKey":"order-alipay-1"}
# {"sessionId":"<SESSION_ID>","planCode":"quarterly_12w","paymentMethod":"credit_card","idempotencyKey":"order-card-1"}

# 7. 支付后再次拉取结果（locked=false，返回完整热量、宏量营养素、逐周曲线与 7 天护关节周计划）
curl -s "$BASE_URL/api/v1/sessions/$SESSION_ID/result"
```

---

## 5. 本地一键启动与自动化测试

### 环境要求
- Node.js 20+（推荐 Node 24）
- PostgreSQL 16（本地 Docker / 原生安装 / Neon 等云 PG 均可）

### 本地启动步骤
```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量（复制 .env.example 为 .env 并填入 DATABASE_URL）
cp .env.example .env

# 3. 生成 Prisma Client、应用迁移并写入预置演示会话
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

# 4. 启动开发服务器
npm run dev
```

### 运行测试套件
```bash
npm run test:unit          # 运行纯域算法、单位换算、Zod 严格校验与 DTO 脱敏单测（29 条，无需数据库）
npm run test:integration   # 运行真实 PostgreSQL 会话与并发乐观锁集成测试（5 条）
npm test                   # 运行全量 43 条测试（单元 + 集成 + E2E；本地无 DB 时自动优雅跳过 DB 用例，CI 下缺 DB 强制失败）
npm run typecheck          # TypeScript 全量严格类型检查
npm run build              # Next.js 生产构建验证
```

### 测试覆盖范围与边界说明

**已覆盖（5 个测试文件，共 43 条 Vitest 自动化测试 + GitHub Actions PostgreSQL 16 实库 CI）**：
1. **健康引擎单测（`tests/unit/health-engine.test.ts`，12 条）**：BMI 分类边界、Mifflin-St Jeor 三性别偏移（`+5/-161/-78`）、热量安全下限钳位（`1200/1350/1500`）、每周速率封顶（`0.75 / 0.40 kg`）、目标 BMI `< 18.5` 标 `CAUTION` 钳位、三类护关节替换周计划、预测曲线单调收敛、极端有效输入无 `NaN`、`inputHash` 确定性。
2. **校验与脱敏单测（`tests/unit/validation-and-dto.test.ts`，13 条）**：`NaN`/`Infinity`/字符串数字/负值/越界/未知字段/原型污染键（`__proto__`/`constructor`）拦截、英制转公制归一化、跨步目标体重矛盾校验、三渠道支付校验与非法渠道拦截、`toFreeResultDto` 物理不含任何敏感付费键。
3. **单位换算与 BMI 提示单测（`tests/unit/unit-conversion.test.ts`，4 条）**：`cmToFeetInches`（含 `inches >= 12` 进位边界 `152.3cm` / `182.8cm`）、`feetInchesToCm`、`kgToLbs`、`lbsToKg`、`getGentleBmiInsight` 在 BMI `18.5 / 25.0 / 30.0` 边界与非法输入下的行为。
4. **会话与并发集成测试（`tests/integration/session-and-concurrency.test.ts`，5 条）**：分步保存与乱序保存、重进恢复、`input_hash` 幂等提交、`Promise.all` 并发写不同步骤零冲突无丢失、`expectedVersion` 乐观锁 `409 Conflict` 附最新快照、`clientSeq` 防旧包覆盖、`DELETE` 撤销后会话与 `GET /result` 均返回 `isStale: true`、缺步 `422` + `missingSteps`。
5. **鉴权与支付闭环 E2E（`tests/e2e/auth-and-pay-loop.test.ts`，9 条）**：非会员 `GET /result` 物理脱敏且伪造 `?paid=true`/`x-subscription: active` 无效、`wechat`/`alipay`/`credit_card` 三渠道支付与非法渠道拦截、带与不带 `idempotencyKey` 幂等不叠加有效期、5 并发 `Promise.all` `/pay` 受部分唯一索引保护仅生成 1 条 `ACTIVE` 订阅、`REQUIRE_PAYMENT_SIGNATURE=true` HMAC-SHA256 错签 `401`/正签 `201`、跨会话复用 `idempotencyKey` 返回 `409 IDEMPOTENCY_KEY_CONFLICT`、跨会话 Cookie 越权拦截 `403` 与预置 Demo 白名单放行、已有 `ACTIVE` 订阅带新 `idempotencyKey` 续费流转、`>64KB` 返回 `413` 与非 JSON `Content-Type` 返回 `415`。

**暂未覆盖项及原因**：
- **浏览器级 Playwright 视觉回归与 E2E**：当前通过 Vitest 直接测试 App Router Route Handlers + 真实 PostgreSQL 16，已完整验证全链路 HTTP 契约、Cookie、鉴权与并发事务；为控制 CI 时长与避免无头浏览器环境抖动，暂未引入 Playwright 截屏回归，后续可在生产部署后针对关键页面补充 Smoke 脚本。
- **真实第三方支付网关 Webhook 回调**：按需求采用模拟支付端点 `POST /pay`，但已预留 `x-mock-signature`（HMAC-SHA256 + `timingSafeEqual`）与 `idempotency_key` 幂等表结构，后续接入微信/支付宝/Stripe 真实 Webhook 时可直接复用同一事务状态机。

---

## 6. AI 使用复盘与架构否决记录

本项目开发过程中，我们将 AI 深度用于 **Prisma Schema 草案生成、Seed 演示数据构造、Mifflin-St Jeor 算法与护关节动作表编写、以及边界测试矩阵补全**，同时对 AI 给出的初始工程方案进行了严格人工评审，**否决并重构了 4 处典型隐患**：

1. **否决「Prisma + PGlite 内存假并发」方案**：
   - *AI 初始建议*：在 Vitest 中用 PGlite 或 SQLite 模拟 PostgreSQL 跑集成测试。
   - *否决原因*：内存单线程引擎无法真实验证 `SELECT ... FOR UPDATE` 行锁、PG 部分唯一索引（`WHERE status = 'ACTIVE'`）以及并发连接池下的事务隔离行为。
   - *最终落地*：在 `.github/workflows/ci.yml` 中挂载真实 `postgres:16` Service Container 运行全部迁移、Seed 与并发测试；本地无库时通过 `tests/helpers/db.ts` 优雅跳过，但在 `CI=true` 时未连接真实 PG 强制失败，杜绝“假绿”。
2. **否决「`assessment_sessions.draft_payload` 父子表双写」方案**：
   - *AI 初始建议*：在 `assessment_sessions` 上保留 `draft_payload JSONB` 汇总列，同时在子表写步骤明细。
   - *否决原因*：当两个步骤并发 `PATCH`（如 `profile` 与 `body_metrics`）时，双写父表同一行会立刻引发锁争用与草稿覆盖丢失。
   - *最终落地*：彻底删除 `draft_payload` 列，仅在 `assessment_step_responses` 按 `(session_id, step_key)` 单步独立落库并做单步乐观锁；读取会话时在内存中合并最多 4 行步骤数据，实现跨步并发零冲突。
3. **否决「`subscriptions.user_id @unique` + 事务内 `try/catch UniqueViolation`」方案**：
   - *AI 初始建议*：直接给 `subscriptions.user_id` 加唯一约束，并在 Prisma 事务里用 `try/catch` 捕获 `P2002` 处理支付重放。
   - *否决原因*：其一，`user_id @unique` 会导致用户订阅过期后续费无法留存历史记录；其二，在 PostgreSQL 事务块中一旦触发 `UniqueViolation`（`23505`），整个事务即进入 `aborted` 状态，后续查询全部报错 `current transaction is aborted`。
   - *最终落地*：改为 `1:N` 订阅历史表 + PG 部分唯一索引 `uniq_active_sub_per_user ON subscriptions(user_id) WHERE status = 'ACTIVE'`；支付事务内先 `SELECT ... FROM users ... FOR UPDATE` 串行化同用户并发，再用 `INSERT INTO payment_events (...) ON CONFLICT (idempotency_key) DO NOTHING RETURNING id` 无异常判重。
4. **否决「`health_assessments` 与会话 1:1 强绑定」方案**：
   - *AI 初始建议*：每个会话仅存一条可原地覆盖的评估结果。
   - *否决原因*：用户查看报告后若返回修改体重/目标，原地覆盖会破坏历史审计快照，也无法准确提示用户当前报告已过期（`isStale`）。
   - *最终落地*：改为 `1:N` 不可变快照表 + `assessment_sessions.latest_assessment_id` 指针 + `input_hash`（SHA-256）；未改数据重复提交幂等返回 `200` 复用快照，修改步骤后自动标记 `isStale: true`，重新提交生成新快照且不影响已有订阅权益。
