# USFCL Quotation Harness · 美国整柜自动报价模板

面向**海外直客（overseas direct customer）**的美国整柜 FCL 报价应用。纯前端 React + Vite + TypeScript + Tailwind，全部数据保存在浏览器 IndexedDB，无后端、无数据库、无环境变量。

固定访问地址：**https://globalvertical.github.io**

---

## 1. 这套报价逻辑是什么

贸易条款（EXW / FOB / CIF）决定「哪些费用由发货人 / 供货商承担」，也决定给海外直客展示哪些费用；服务条款（港到港 / 门到港 / 港到门 / 门到门 / DAP / DDP）决定「我们报哪一段链路」。

| 贸易条款 | 客户可见的费用区间 | 客户看不到的部分（由供应商承担） |
| --- | --- | --- |
| EXW | 起运港/国内段 + 海运 + 目的港 + 清关 + 派送 + 税费 | 无（全链路明细） |
| FOB | 海运段 + 目的港 + 清关 + 派送 + 税费 | 国内段（拖车、报关、THC/文件等） |
| CIF | 目的港 + 清关 + 派送 + 税费 | 国内段 + 海运费（含保险） |

- 六个服务条款在**任意贸易条款下都可选**；不同组合只会改变「该区间内哪些费用计入客户报价」。
- CIF / FOB 下，被隐藏的供应商承担费用不会以任何金额出现在界面或 Excel / PDF 中，只在「供应商承担（不向客户收费）」区块列出环节名称，并在顶部提示「国内段与海运费由供货商承担」。
- DAP 与 DDP 的分界线仍是美国进口关税及清关税费：DAP 标记为 ❌ 未涵盖并由买方承担，DDP 计入总价。

推导规则全部是配置表，不在 UI 里写死：

- `lib/catalog.ts` → `TRADE_TERM_MATRIX`（贸易条款 → 可选服务条款）
- `lib/catalog.ts` → `TRADE_TERM_VISIBILITY`（贸易条款 → 客户可见环节 /  supplier 承担环节）
- `lib/catalog.ts` → `SERVICE_TERMS`（服务条款 → 计入报价的费用代码集合）
- `lib/pricing.ts` → `buildDocument()`（唯一计算入口，界面 / Excel / PDF 共用同一份文档模型）

## 2. 费用库（按你给的固定成本明细）

`lib/catalog.ts` 的 `FEE_DEFINITION` 是费用主数据：code、中英文名（`locales/zh.ts`、`locales/en.ts`）、环节、计费方式、币种、默认金额、备注。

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

**不列入固定成本**的项在「本报价未涵盖」区块单列：查验费及仓租/拖车/掏箱、滞港、滞箱、仓储、等待/司机滞留、Drop fee、二次派送、空柜超期、特殊认证、超重超限、单次 Bond（收货人无年度 Continuous Bond 时）、关税（DAP）、保险、汇率波动。

币种：国内段 CNY、海运/美国段 USD。报价单同时展示 **CNY 国内段小计**、**USD 美国段小计**、**汇率（USD/CNY，可改）**，并折算为 **USD 总报价**；录入的金额不会被强制换算，只有总计按汇率折算。

## 3. 快速开始

```bash
npm install          # 安装依赖
npm run dev          # 本地开发 http://localhost:5173
npm run typecheck    # TypeScript 检查
npm run build        # 生产构建 → dist/
npm run preview      # 预览构建产物
```

Node ≥ 20（开发使用 Node 24）。首次打开会自动写入公司档案与 4 份示例报价（分别使用 4 种导出风格）。

> Windows 提示：若 `npm` 报执行策略错误，使用 `npm.cmd`；若 esbuild 在系统临时目录报 `Access is denied`，把 `TEMP`/`TMP` 指向项目内 `.tmp` 目录再构建。

## 4. 部署到 GitHub Pages

固定地址：`https://globalvertical.github.io`，仓库必须严格命名为 `globalvertical.github.io`（用户名站点）。

### 方式 A：本仓库内置脚本（推荐，已实际使用）
```bash
# 将具有 repo 权限的 GitHub Token 写入 .tmp/gh-token.txt（已在 .gitignore 中）
node scripts/deploy-gh.mjs
```
脚本会：创建/更新仓库 → 用 Git Data API 上传 `dist/`（站点根）与源码 → 开启 Pages（main 分支根目录）→ 轮询访问地址。

### 方式 B：gh-pages 包
`package.json` 已配置：
```json
"homepage": "https://globalvertical.github.io",
"deploy": "gh-pages -d dist"
```
```bash
npm run build
npm run deploy
```
首次需要配置 remote：
```bash
git remote add origin https://globalvertical:<TOKEN>@github.com/globalvertical/globalvertical.github.io.git
```
> GitHub 已不允许用账户密码做 Git HTTPS 认证，必须使用 Personal Access Token（classic，勾选 `repo`；或 fine-grained 勾选目标仓库 Contents: Read and write）。如账户开启 2FA，密码推送会被拒绝，同样需 PAT。
> 本次交付通过已登录的 GitHub 会话生成 30 天有效的 classic PAT，保存在本机 `.tmp/gh-token.txt`（未提交、未写入站点），到期后请重新生成。

### 方式 C：GitHub Actions
仓库 Settings → Pages → Source 选择 GitHub Actions，构建 `npm ci && npm run build`，发布 `dist/` 为 Pages artifact。

## 5. 目录结构

```
src/                  React 组件、页面、状态
  components/         编辑器卡片、矩阵、覆盖条、费用表、主题选择器、文档预览
  pages/              概览 / 报价列表 / 报价编辑 / 版本快照 / 公司设置
  state/              语言 + 公司档案 + Toast 上下文
lib/                  领域逻辑（不依赖 React）
  catalog.ts          贸易条款矩阵、客户可见性、服务条款覆盖、费用主数据、排除项
  pricing.ts          文档构建：费用金额、CNY→USD 折算、环节覆盖、未涵盖清单
  themes.ts           6 套导出风格（明亮高级）
  db.ts               IndexedDB 封装（报价 / 版本快照 / 设置）
  seed.ts             种子数据
  archive.ts          录档导出 / 导入
  validation.ts       必填校验
  export/             Excel（exceljs）、PDF（jsPDF + html2canvas）、LOGO 压缩
locales/zh.ts, en.ts  中英文字典（含全部费用项、条款、导出文案）
public/               logo-placeholder.png、favicon.png
scripts/              make_assets.py、deploy-gh.mjs、QA 脚本
```

## 6. 主要功能

- **双语**：默认中文，右上/侧栏切换 English，全部界面文案、费用项、条款说明、导出文件同步切换；选择写入 `localStorage` 与报价记录。中文模式下费用项同时显示英文对照，英文模式纯英文。
- **六环节覆盖**：起运港及国内段 / 海运段 / 目的港码头 / 美国清关 / 美国末端派送 / 税费，每项 ✅ 已涵盖 / ⚠️ 部分涵盖 / ❌ 未涵盖；点击覆盖条查看环节明细。
- **客户视图**：按贸易条款隐藏供应商承担环节，导出文件不出现其金额。
- **费用手工覆盖**：任意金额可改，标记「已手动覆盖」，可一键恢复默认。
- **版本快照**：每次保存生成不可变 v1、v2…；历史版本锁定，可查看完整快照，或以「基于此版本创建新版本」复制为草稿。
- **录档**：单份报价导出 JSON（含全部版本与当时 LOGO 副本），可导入恢复；公司设置页支持全量备份 / 导入 / 清空。
- **导出风格**：6 套主题（海军蓝·铜、象牙白·香槟金、澄澈蓝·银、松林绿·黄铜、勃艮第红·香槟、石板灰·薄荷），预览、Excel、PDF 同步应用，LOGO 与版式不变。
- **响应式**：桌面侧栏 + 2×N 卡片网格；手机顶栏 + 单列堆叠、费用表重排；无横向溢出。

## 7. Excel 导出（exceljs）

纯前端 `exceljs/dist/exceljs.min.js`，浏览器内生成并触发下载：

- 全部单元格：`horizontal='center'`、`vertical='middle'`、`wrapText=true`；
- 所有行高 **55pt**、所有列宽 **65 wch**（`ws.columns` / `row.height` 全量设置）；
- 第 1 行 A1 插入 LOGO（高 42px，按比例缩放）；B1:C1 公司中英文名 + 联系方式；D1「整柜报价单 / FCL Quotation」；
- 2–3 行报价元信息，4–6 行客户信息，7–9 行货物信息，第 10 行起按六环节分组：环节标题（合并、浅色底、状态与环节小计）→ 逐项（费用项双语 / 状态 / 金额币种 / 计费说明）→ 环节小计；
- 末尾：国内段 CNY 小计、美国段 USD 小计、汇率、不含税小计、税费小计、总报价、供应商承担说明、未涵盖清单、条款与备注；
- Sheet 2「Coverage · 费用边界说明」：环节 / 费用项（双语）/ 状态 / 说明；
- 文件名：`USFCL-<报价编号去掉前缀>-YYYYMMDD.xlsx`。

> 工作表名不能包含 `/`（ExcelJS 会报错），因此使用 `Quotation · 报价单`、`Coverage · 费用边界说明`。

## 8. PDF 导出（纯前端，无需 Puppeteer/Playwright）

`jspdf` + `html2canvas`，服务端零依赖：

- 文档 HTML 按「原子块」排版，先测量每块高度，再按 A4（794×1123 CSS px）分页，**行级不截断**；
- 页面容器左右/底部 0 边距，顶部页面 8mm 安全区 + 页头 2mm 内边距；页脚为整宽深色条，保证底部满出血；
- 每页 `html2canvas`：桌面版 `scale=2`、手机版 `scale=3`，JPEG 质量 0.92，矢量排版后栅格化，文字放大清晰；LOGO 压缩到 ≤400px 宽、base64 内联；
- 桌面版信息区 2 列网格，手机版单列堆叠（480px 版式，独立分页）；
- 文件名：`USFCL-<编号>-YYYYMMDD-desktop.pdf` / `-mobile.pdf`；
- 10 篇内容与 Excel 一致（公司/客户/货物/元信息/六环节费用/小计/总价/覆盖说明/未涵盖/有效期）。

> 未使用 Puppeteer / Playwright，因为部署目标是 GitHub Pages 纯静态托管；xlsx-js-style 也未使用，Excel 仅由 exceljs 生成，避免样式冲突。

## 9. LOGO、公司档案与快照

- 公司设置页支持 PNG / JPG / WebP，最大 2MB；上传后压缩到 600px 宽以内，base64 存入 IndexedDB `settings.company`，同时记录原始文件名与上传时间。
- 未上传时使用 `public/logo-placeholder.png`，导出不报错。
- 保存报价时把**当时的 LOGO base64 副本**写入版本快照（`versions[].logo`），历史版本导出永远使用当时 LOGO；公司名称/地址等档案信息取当前公司档案。
- 导出时 LOGO 再压缩到 400px 宽，Excel 锚定 A1（高 42px）、PDF 页头左上角（高 48px，object-fit: contain）。

## 10. IndexedDB 持久化

数据库 `usfcl-quotation-harness`（v1）：
- `quotes`：当前可编辑报价（含 `current` 输入、`currentVersion`、列表字段）；
- `versions`：不可变快照（`document` 完整文档 + `snapshot` 输入 + LOGO）；
- `settings`：`company` 公司档案、`seeded` 初始化标记。

刷新/关闭浏览器数据不丢失；清除站点数据即清空。公司设置页提供「导出全量备份 / 导入备份 / 清空本地数据」。

## 11. 录档导入导出

- 报价编辑页 →「导出录档」（JSON，含 `quote` + 全部 `versions` + 当时 LOGO）；
- 报价列表页 →「导入录档」→ 选择 JSON，编号冲突时自动加 `-R2` 后缀；
- 备份文件格式：`{format:'usfcl-quotation-archive', formatVersion:1, quote, versions}` / `usfcl-full-backup`。

## 12. 主题与视觉

6 套主题定义在 `lib/themes.ts`，每套只包含颜色 token（纸色、主色、强调色、浅底、线条、正文），版式完全一致。PDF 用 CSS 变量替换生成，Excel 用主题色填充表头/环节/汇总；预览与导出共用同一文档模型与主题。全部为浅色底、深色字、单一强调色，满足「明亮高级」要求。

## 13. 验收自测

`scripts/qa/` 内含 Playwright 脚本（需本地 `npm i --no-save playwright-core`）：

```bash
node scripts/qa/run-qa.mjs        # 39 项：双语 / 矩阵 / 客户视图 / 版本 / 导出 / 移动端
node scripts/qa/verify-excel.mjs  # 行高 55、列宽 65、居中换行、LOGO、费用项
```

导出文件校验：Excel 全部行高 55 / 列宽 65 / 对齐居中换行 / A1 LOGO；PDF 实测内容像素范围 x[0,595]、y 底部到 841（页面 595×842pt），即左右与底部零白边，顶部约 8–10mm 安全区。

## 14. 已生成的示例

`deliverables/`（本地）内含本次 QA 导出的 `quote-zh.xlsx`、`quote-desktop.pdf`、`quote-mobile.pdf`、`quote-archive.json`，可直接查看版式与主题效果。
