# Lernicks 山湖主题 · 2026-12-14

本次更新覆盖 lernicks.cn、note、tbl、mk 四站，共五个页面模板。GitHub 代码更新后，腾讯云仍需单独安装和验证。

## 预览与维护

在工作区根目录运行 `node design/lake-preview.cjs`，打开 http://127.0.0.1:18842/ 。便签、图床、文档入口分别为 /note/、/tbl/、/mk/ 。示例阅读页为 /d/f0110de012345678 。仅监听本机，使用示例数据，拒绝写入。浏览器会保存外观偏好。

- 山湖为支持 CSS 嵌套与 :has 的浏览器提供默认外观。保留旧选择，原“新版”在选项中显示为“纸页”。便签仍可选择经典或科技。
- 通过 `design/lake.css`、`design/lake.svg`、`design/lake-icons.js`、`design/lake.js` 修改外观。插画全部内嵌。文档的新建与编辑工具栏只对当前选区插入标记，文档格式和服务器接口保持原样。
- 修改后依次运行 `node design/build-lake.cjs` 和 `node deploy/build-lake-installer.cjs`。构建器兼容本地和仓库两种目录布局。重建会更新安装器，发布前请重新核对哈希。
- `node tests/lake-ui.cjs` 使用 Edge 和本机 Playwright，覆盖 320、390、768、1024、1366、1440 像素，截图在 `design/lake-preview/`。在其他检出可用环境变量 `PLAYWRIGHT_MODULE` 指定 Playwright 模块路径。便签测试复用 `tests/note-security.integration.cjs` 的隔离服务。
- `node tests/lake-installer.cjs` 模拟安装、检查失败恢复和重复安装。可加 `--compare-public`，只下载四个公开首页，在内存中验证新版补丁。阅读页使用本地模板。
- 已运行便签安全、图床及文档的隔离集成测试，包括 Edge 文档渲染故障恢复。未操作公网业务数据。

## 离线安装器

`deploy/install-lake-20261214.sh` 的 SHA-256 为 `f77c79d3968fc6c8440c7974b4ac74baccc66a131a35523d015bf1e8a3a6daa7`。脚本内含完整更新，无需下载其他包。

将已核验的脚本放到服务器 /tmp/ 后，可执行以下预检。预检不会替换页面。

```bash
cd /tmp
echo 'f77c79d3968fc6c8440c7974b4ac74baccc66a131a35523d015bf1e8a3a6daa7  install-lake-20261214.sh' | sha256sum -c - &&
sudo bash install-lake-20261214.sh --check
```

正式安装使用 `sudo bash /tmp/install-lake-20261214.sh --apply`。仅给现有模板添加山湖样式、展示脚本及主题选项，保留服务器其他变更。旧主站若没有反馈页面，导航使用便签站已有反馈入口。

- /root/main/index.html
- /root/telegram-notes/public/index.html
- /root/tbl/index.html
- /root/mk/index.html
- /root/mk/document.html

只备份变动的 HTML 到 /root/lake-code-backup-* 。现有站点从文件读取页面，无需重启。替换后核对五份文件及 1149、3000、1148、1151 四个端口的首页，检查失败则恢复本次修改的页面。如其他程序同时修改文件，安装器会跳过冲突文件并报告。安装后仍需核对公网结果。
