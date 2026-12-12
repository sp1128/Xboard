# 新版后台（admin-ui）

用来逐步替换 `public/assets/admin`（上游预编译、没有源码的旧后台）。技术栈：Vite + React + TypeScript，纯 CSS，无 UI 组件库。

- 访问地址：`/{后台路径}/next`，入口模板 `resources/views/admin-next.blade.php`
- 登录态与旧后台共用（localStorage `XBOARD_ACCESS_TOKEN`），两边可以来回切换
- 还没迁移的页面在侧边栏标「旧版」，点击会打开旧后台对应页面
- 只调用现有的 `/api/v2/{后台路径}/...` 接口，请求参数与旧后台保持一致

## 开发

```bash
cd admin-ui
npm ci
# 另开一个终端运行 php artisan serve（默认 127.0.0.1:8000），开发服务器会把 /api 代理过去
npm run dev            # 打开 http://localhost:5173 ，index.html 里的 secure_path 默认是 admin
```

## 提交前

```bash
npm run typecheck      # TypeScript 检查（未定义的函数、字段写错都会报错）
npm run lint
npm run build          # 产物输出到 ../public/assets/admin-next，需要一起提交
npm run test:e2e       # Playwright 冒烟测试（接口桩，不需要后端）
```

服务器部署不需要 Node：构建产物已经在仓库里。CI 会重新构建并确认产物与源码一致。

## 约定

- 金额：订单接口里是「分」，用户接口里余额/佣金已经是「元」；流量字段都是字节
- `user/update` 只提交改动过的字段，但始终带 `invite_user_email`（后端缺这个字段会清空邀请人）
- 列表筛选格式：`{ id, value }`，value 为 `"eq:1"` 这类「运算符:值」、数组（in）或普通字符串（模糊匹配）
- 套餐：`transfer_enable` 单位是 GB，价格单位是元，键用新版周期名（monthly、quarterly…），空价格提交 null
- 节点：`server/manage/batchUpdate` 只要带了 `machine_id` 键就会改绑定，批量显示/启用时不要带它
- 节点表单（`src/pages/servers/nodeForm/`）：新建时 protocol_settings 取旧后台各协议的默认值；编辑时从节点现有配置出发，只改动过的项，其余原样带回。没有父节点时 parent_id 提交 null（旧后台提交 "0"，会让 check:server 漏掉这些节点）

## 界面风格

顶栏调色板按钮可切换三套风格，选择存在 localStorage 的 `XBOARD_ADMIN_NEXT_THEME`：

- `soft` 活泼柔和（默认）
- `classic` 企业经典
- `dark` 暗色科技

颜色都在 `src/styles.css` 开头的变量里，组件只用语义变量（`--accent`、`--surface` 等）；某套风格独有的细节写在「主题细节」一节。新增组件时不要写死颜色。

`Ctrl/⌘ + K` 打开快速跳转（`src/components/CommandPalette.tsx`），可搜菜单、按邮箱搜用户、按订单号查订单。
