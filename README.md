# USFCL Quotation Harness · 美国整柜报价模板

面向**海外直客（overseas direct customer）**的美国整柜 FCL 报价应用。纯前端 React + Vite + TypeScript + Tailwind，数据保存在浏览器 IndexedDB，无后端、无数据库、无环境变量。

- 固定访问地址：**https://globalvertical.github.io**
- 公司：GlobalVertical / 环球沃客
- 报价币种：**全部 USD**（国内段人民币成本按管理员维护的月度汇率折算，默认 1 USD = 6.5 CNY）

---

## 1. 报价模型

贸易条款（EXW / FOB / CIF）决定「哪些费用由发货人 / 供货商承担」，从而决定给海外直客展示哪些费用；服务条款（港到港 / 门到港 / 港到门 / 门到门 / DAP / DDP）决定我们报哪一段链路。

| 贸易条款 | 客户可见的费用区间 | 客户看不到的部分（供应商承担） |
| --- | --- | --- |
| EXW | 起运港/国内段 + 海运 + 目的港 + 清关 + 派送 + 税费 | 无（全链路明细） |
| FOB | 海运段 + 目的港 + 清关 + 派送 + 税费 | 国内段（拖车、报关、THC/文件等） |
| CIF | 目的港 + 清关 + 派送 + 税费 | 国内段 + 海运费（含保险） |

- **六个服务条款在任意贸易条款下都可选**；组合只改变「该区间内哪些费用计入客户报价」。
- FOB / CIF 下被隐藏的供应商承担费用不会以任何金额出现在界面或 Excel / PDF 中，只在「供应商承担（不向客户收费）」区块列出环节名称，并在文档顶部提示「国内段 / 海运费由供货商承担」。
- DAP 与 DDP 的分界线是美国进口关税及清关税费：DAP 标记 ❌ 未涵盖（买方承担），DDP 计入总价。

规则均为配置表，不在 UI 写死：

- `lib/catalog.ts` → `TRADE_TERM_MATRIX`（贸易条款 → 可选服务条款）
- `lib/catalog.ts` → `TRADE_TERM_VISIBILITY`（贸易条款 → 客户可见环节 / 供应商承担环节）
- `lib/catalog.ts` → `SERVICE_TERMS`（服务条款 → 计入报价的费用代码集合）
- `lib/pricing.ts` → `buildDocument()`（唯一计算入口：界面 / Excel / PDF / 预览共用）

## 2. 费用库（按固定成本明细）

`lib/catalog.ts` 的 `FEE_DEFINITION` 是主数据；中英文名称在 `locales/*.ts`。国内段成本以 **CNY** 录入，海运/美国段以 **USD** 录入，报价展示统一折算为 **USD**。

### 国内段（CNY）
| code | 费用项 | 计费 |
| --- | --- | --- |
| origin_trucking | 出口拖车费 | 按柜 |
| origin_thc | 起运港码头操作费 THC | 按柜 |
| documentation | 文件费 DOC | 按票 |
| booking_fee | 订舱费 | 按票 |
| export_declaration | 出口报关费 | 按票 |
| eir_seal | EIR 与封条费 | 按柜 |
| vgm | VGM 申报费 | 按票 |

### 海运段（USD）
| code | 费用项 | 说明 |
| --- | --- | --- |
| ocean_freight | 锁价海运费 | BAF / LSS 已打包；PSS 等条件附加费不含 |
| ams | AMS 申报费 | 按票，反恐舱单 |
| insurance | 保险费 | 按货值 %，CIF 下通常计入 |

### 美国段（USD）
| code | 费用项 | 说明 |
| --- | --- | --- |
| do_fee | 换单费 D/O | 提柜前必付 |
| ddc | 目的港交货费 DDC | 不再另列 DTHC |
| tmf | 交通缓解费 TMF / PierPass | LA/LB 官方费率 |
| ctf | 清洁卡车费 CTF | LA/LB 环保合规 |
| isf | ISF 申报费 | 10+2，按票 |
| customs_clearance | 报关行代理费 | 标准正式报关 |
| destination_trucking | 基础拖车费 Line Haul | 商业地址纯运输段 |
| chassis | 车架费 | 按标准周转天数锁定 |
| fsc | 拖车燃油附加费 FSC | 锁价比例（约 18%） |
| demurrage_detention | 滞港滞箱费 | 默认不预收，异常费用 |

### 税费（仅 DDP 计入）
`duties` 关税、`mpf` 商品处理费、`hmf` 港口维护费。

**不列入固定成本**的项目在「本报价未涵盖」区块单列：查验费及仓租/拖车/掏箱、滞港、滞箱、仓储、等待/司机滞留、Drop fee、二次派送、空柜超期、特殊认证、超重超限、单次 Bond（收货人无年度 Continuous Bond 时）、关税（DAP）、保险、汇率波动。

## 3. 管理员与月度汇率

- **点击页面左上角公司 LOGO** → 管理员登录（`#/admin`）。
- 账号 / 密码：**RAYMOND / RAYMOND**（前端校验，仅内部操作便利；见下方安全说明）。
- 登录后可维护**每月 USD/CNY 汇率**：新增/覆盖月份、修改或删除历史月份、保存立即生效；页面同时展示当前生效汇率与折算示例。
- 报价生效汇率：按报价日期的月份取该月汇率；该月未配置时取最近的更早月份；都没有则用默认 **6.5**。
- 汇率变更后，重新打开报价/刷新页面，所有国内段费用、环节小计、合计、Excel/PDF 都会按新汇率重算（已保存的历史版本快照保持当时金额与汇率不变）。
- 安全说明：这是纯静态站点，管理员校验只用于内部流程，**不构成服务端安全边界**；不要在站点内保存敏感数据。

汇率相关代码：`lib/fx.ts`（默认 6.5、按月份解析）、`lib/db.ts`（`fxRates` 设置）、`src/state/AppContext.tsx`（全局注入）、`src/pages/Admin.tsx`（管理界面）。

## 4. 单语导出（中文 / 英文严格隔离）

- 中文报价单：标题、字段标签、费用项、环节名、条款、按钮说明、页脚、Excel 工作表名与表头 —— **全部中文**，不出现英文模板文字（`CIF`、`USD`、柜型 `40HQ`、报价编号、邮箱/网址等标准缩写与数据除外）。
- 英文报价单：全部英文，不出现任何中文模板文字。
- 公司名、地址、品名随语言取对应字段：中文单据显示「环球沃客」与中文地址/品名，英文单据显示「GlobalVertical」与英文地址/品名；客户名称、收货地址等客户数据按其录入内容原样输出。
- 语言切换实时生效，写入 `localStorage` 与报价记录；预览、Excel、PDF 共用当前语言。

## 5. 快速开始

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build        # → dist/
npm run preview
```

Node ≥ 20（开发使用 Node 24）。首次打开自动写入公司档案（GlobalVertical / 环球沃客）、默认汇率 6.5 与 4 份示例报价。

> Windows：若 `npm` 被 PowerShell 执行策略拦截，使用 `npm.cmd`；若 esbuild 在系统临时目录报 `Access is denied`，把 `TEMP`/`TMP` 指向项目内 `.tmp` 再构建。

## 6. 部署到 GitHub Pages

固定地址 `https://globalvertical.github.io`，仓库必须命名为 `globalvertical.github.io`。

### 方式 A：内置脚本（本次实际使用）
```bash
# 将 repo 权限的 GitHub Token 写入 .tmp/gh-token.txt（已被 .gitignore 忽略）
node scripts/deploy-gh.mjs
```
脚本：创建/更新仓库 → Git Data API 上传 `dist/`（站点根）与源码 → 开启 Pages（main / 根目录）→ 轮询地址。

### 方式 B：gh-pages
```bash
npm run build
npm run deploy
```
`package.json` 已配置 `homepage` 与 `deploy: gh-pages -d dist`；remote 需使用 PAT（GitHub 已禁止账户密码用于 Git HTTPS）。

### 方式 C：GitHub Actions
Settings → Pages → Source: GitHub Actions，构建 `npm ci && npm run build` 并发布 `dist/`。

> 本次部署通过已登录的 GitHub 会话生成 30 天 classic PAT（`repo` scope），保留在本机 `.tmp/gh-token.txt`，未提交、未写入站点；到期后请重新生成。

## 7. 目录结构

```
src/                  页面、组件、状态
  pages/              Dashboard / QuoteList / QuoteEditor / QuoteVersion / CompanyProfile / Admin
  components/         信息卡、矩阵、覆盖条、费用表、汇总、主题选择、预览
  state/              语言 + 公司 + 汇率 + 管理员 + Toast
lib/
  catalog.ts          贸易矩阵、可见性、服务覆盖、费用主数据、排除项
  pricing.ts          文档构建（USD 折算、覆盖状态、合计）
  themes.ts           6 套导出风格
  fx.ts               默认汇率与月度汇率解析
  db.ts               IndexedDB
  seed.ts             种子数据
  archive.ts          录档导出/导入
  validation.ts       校验
  export/             Excel（exceljs）、PDF（jsPDF + html2canvas）、LOGO 压缩
locales/zh.ts, en.ts  中英文字典
public/               logo-placeholder.png、favicon.png
scripts/              make_assets.py、deploy-gh.mjs、QA
```

## 8. 功能清单

- 六环节覆盖条（起运/海运/目的港/清关/派送/税费），✅ / ⚠️ / ❌ + 环节小计，点击展开明细。
- 按贸易条款隐藏供应商承担环节，客户文档不出现其金额。
- 费用金额可手工覆盖，标记「已手动覆盖」并可恢复默认；国内人民币成本按汇率折算后以 USD 显示与编辑。
- 保存即生成不可变版本 v1、v2…；历史版本锁定，可查看快照或「基于此版本创建新版本」。
- 单份报价录档 JSON 导出/导入；全量备份/恢复/清空。
- 6 套导出风格（海军蓝·铜 / 象牙白·香槟金 / 澄澈蓝·银 / 松林绿·黄铜 / 勃艮第红·香槟 / 石板灰·薄荷），预览与 Excel/PDF 同步。
- 响应式：桌面侧栏 + 双列，手机顶栏 + 单列，无横向溢出。

## 9. Excel 导出（exceljs）

- 所有单元格水平居中、垂直居中、自动换行；所有行高 **55pt**，所有列宽 **65 wch**；
- 第 1 行 A1 插入 LOGO（高 42px）；B1:C1 公司名与联系方式（随语言）；D1 单据标题；
- 2–3 行报价元信息，4–6 行客户信息，7–9 行货物信息；第 10 行起按六环节分组：环节标题（合并、浅色底、状态、环节小计）→ 费用项（单语）/ 状态 / USD 金额 / 说明 → 环节小计；
- 末尾：汇率说明、不含税小计、税费小计、总报价、供应商承担说明、未涵盖清单、条款备注、报价方；
- Sheet 2：环节 / 费用项 / 状态 / 说明；
- 工作表名随语言：`报价单` + `费用边界说明`（中文）或 `Quotation` + `Coverage`（英文）；
- 文件名：`USFCL-<报价编号去掉前缀>-YYYYMMDD.xlsx`。

> Excel 工作表名不能包含 `/`（ExcelJS 会抛错），因此未使用 `Quotation / 报价单` 形式。

## 10. PDF 导出（纯前端）

`jspdf` + `html2canvas`，不依赖 Puppeteer / Playwright：

- 文档 HTML 先按原子块测量高度，再按 A4（794×1123 CSS px）分页，行级不截断；
- 页面左右/底部 0 边距，顶部 8mm 安全区；页脚为整宽深色条，保证底部满出血；实测内容像素 x[0,595]、底部到 841（页面 595×842pt）；
- 桌面版 `scale=2`、手机版 `scale=3`，JPEG 0.92；LOGO 压缩至 ≤400px 宽、base64 内联；
- 桌面版信息区双列网格，手机版单列堆叠（480px 版式独立分页）；
- 文件名：`USFCL-<编号>-YYYYMMDD-desktop.pdf` / `-mobile.pdf`；
- 内容与 Excel 一致：公司/客户/货物/元信息/六环节费用/小计/合计/覆盖说明/未涵盖/有效期。

## 11. LOGO 与快照

- 公司设置支持 PNG / JPG / WebP（≤2MB），压缩至 600px 宽内并以 base64 存入 IndexedDB `settings.company`，记录文件名与上传时间。
- 未上传时使用 `public/logo-placeholder.png`，导出不报错。
- 保存报价时写入**当时 LOGO 的 base64 副本**（`versions[].logo`），历史版本导出用当时 LOGO；公司名/地址取当前档案。
- 导出时再压缩到 400px 宽：Excel A1 高 42px，PDF 页头高 48px。

## 12. IndexedDB

数据库 `usfcl-quotation-harness`（v1）：
- `quotes`：当前可编辑报价；
- `versions`：不可变快照（文档 + 输入 + LOGO + 汇率）；
- `settings`：`company`、`fxRates`、`seeded`。

刷新/关闭浏览器数据不丢失；清除站点数据即清空。公司设置页提供全量备份/导入/清空。

## 13. 录档

- 导出：`{format:'usfcl-quotation-archive', formatVersion:1, quote, versions[]}`；
- 导入：编号冲突自动加 `-R2`；
- 列表页与公司设置页均可导入。

## 14. 主题

`lib/themes.ts` 定义 6 套 token（纸色/主色/强调色/浅底/线条/正文），版式完全一致；PDF 通过 CSS 变量替换生成，Excel 用主题色填充表头/环节/汇总。

## 15. 自测

```bash
npm i --no-save playwright-core
node scripts/qa/run-qa.mjs        # 45 项：双语/单语预览、矩阵、客户视图、汇率管理、导出、移动端
node scripts/qa/verify-excel.mjs  # 行高 55、列宽 65、居中换行、LOGO、单语、USD
node scripts/qa/check-layout.mjs  # 预览排版无截断/溢出
```

## 16. 示例交付

`deliverables/` 内含从应用实际导出的中文 Excel、英文 Excel、Desktop PDF、Mobile PDF 与录档 JSON，可直接核对版式与主题。
