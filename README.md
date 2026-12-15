# Xidong Wu — Academic Homepage

吴熙东的个人学术主页，目前为新加坡国立大学（NUS）博士研究生，研究方向为医学世界模型，展示论文、教育经历、学术服务和个人动态。

- GitHub Pages：<https://xidong66.github.io/>
- 自定义域名配置：`CNAME` 中的 `wuxidong.com`。使用前请核对域名 DNS 和仓库 Pages 设置。

项目是直接发布的静态 HTML/CSS/JavaScript 网站，无需 npm、Hugo 或构建步骤。

## 目录

```text
index.html                 首页和个人资料
css/redlounge.css           原有主题样式
css/site.css                首页布局、手机适配和引用弹窗样式
js/citations.js             BibTeX 复制与下载降级处理
js/preferences-init.js      首屏深浅色设置，避免刷新时主题闪烁
js/preferences.js           中英文、深浅色、新加坡时钟和共享翻译
css/preferences.css         偏好控件和时钟样式
js/home-bug.js              首页线框虫子、可恢复文字效果与信鸽捉虫
css/home-bug.css            Bug/Fix 控件、文字效果和信鸽样式
studio/index.html           交互式研究工作台（/studio/）
css/studio*.css             工作台、研究展品与地球仪布局
js/studio.js                工作台弹窗、交互和动画控制
js/studio-scene.js          Three.js 相机、物件交互和合成 ECG
js/studio-room.js           书房、桌面、双侧屏和空间投影
js/studio-furniture.js      书架与样本柜
js/studio-sky.js            滨海湾夜景、鱼尾狮和月亮
js/studio-section.js        模拟切片及其空间表达图
js/studio-exhibits.js       研究展品交互
js/studio-entrance.js       多语言问候入场与书桌镜头
js/studio-letter.js         折纸、火漆盖戳和信鸽送信动画
js/studio-animation.js      可取消且支持减少动态效果的动画工具
js/vendor/three/            本地 Three.js 0.180.0 与 MIT 许可证
assets/studio/              工作台预览图与 Natural Earth 地图数据
assets/bibtex/              可下载的 BibTeX 引用，每篇论文一个文件
assets/img/                 照片、校徽、期刊标识
assets/paper/               论文相关图片
assets/pdf/XidongWuCV.pdf   简历
minds/md/                  历史笔记 Markdown 源文件
minds/html/                历史笔记导出文件（保留原路径）
tools/check_site.py         首页结构和本地资源检查
tools/md2html.py            可选的 Markdown 转 HTML 工具
.github/workflows/         自动检查配置
CNAME                      GitHub Pages 自定义域名
```

`css/styles.css`、`css/academicons.min.css` 和 `js/scripts.js` 是历史模板文件，当前首页不加载它们。已有编辑器配置也保留原文件；`.gitignore` 只阻止新增本地配置和缓存进入版本管理。

## 本地预览

在包含 `index.html` 的仓库根目录运行（Python 3.10 或更高版本）：

```bash
python tools/serve_site.py --port 8000
```

浏览器打开 <http://127.0.0.1:8000/>，按 `Ctrl+C` 停止。

从首页折角或侧栏的 **Research Studio** 进入书房，也可直接打开 <http://127.0.0.1:8000/studio/>。在全景、书架、桌面、样本柜与窗景之间切换，点击物件或下方的按钮进行探索。左屏展示模拟病理切片，放大后可以拖动查看。切换到空间转录组时，视野保持不变。右屏展示虚构的病历时间线。电路板提供可调心率的合成 ECG 演示。

地球仪支持拖动、缩放和城市切换。键盘可输入简单命令探索工作台。点开信封能写信、折信、盖戳和放飞信鸽，最后在邮件客户端确认发送到 `xidong03@163.com`。实现与素材来源见 [工作台维护说明](docs/studio-assets.md)。

请通过 HTTP 预览。直接双击 HTML 会影响外部资源加载和引用文件读取。首页使用 Pure CSS、Google Fonts 和 MapMyVisitors 外部资源，需要网络；第三方资源不可用时，字体会回退到本地字体。

主页与工作台顶部可切换 `[Light | Dark]` 和 `[EN | 中]`；选择会在刷新及页面间跳转时保留。首次访问使用系统深浅色设置和英文界面。正文、导航、教育经历、弹窗和工作台提示均支持中文；论文题目、期刊名称、作者和 BibTeX 保持正式出版写法。新加坡时钟固定使用 `Asia/Singapore`（UTC+8），每秒更新，不随访客所在地变化。

首页顶部另有 `[Bug | Fix]`：点击 Bug 召唤霓虹线框蜘蛛，爬行并随机拉伸、旋转、着色可见词句；点击 Fix 或按 Escape，写信页的同款信鸽会叼走虫子，再恢复文字。视觉参考 [rybinfx 的 Web Crawlers](https://www.buildertools.sh/inspiration/web-crawlers)，采用本项目原创 Canvas 与文字覆盖层实现，未引入参考站代码或视频素材。原文、链接和排版保持可恢复，最多保留 36 处文字效果；切换语言时清除旧文字效果，关闭页面时清理，后台标签暂停绘制。减少动态效果模式使用轻微静态文字变化，并短暂显示信鸽捉虫画面后直接恢复。

翻译统一维护在 `js/preferences.js`，页面通过 `data-i18n` 标记引用；动态工作台消息通过 `SitePreferences.t()` 读取。新增院系、导师或入学时间前请核实信息；当前 NUS 教育条目只显示博士生身份与在读状态。

## 更新内容

个人计划页面入口为 `/planner/`，提供登录后的月／周／日日历、任务清单、周期任务和手机电脑同步。右侧每个循环任务只显示一条，带循环标志及当前待完成日期。使用前需在 Supabase 运行 `supabase/planner.sql` 并创建自己的登录账号，完整步骤见 [个人计划配置说明](docs/planner-setup.md)。网页使用本地固定版本的 FullCalendar 与 Supabase JS，公开连接配置位于 `js/planner-config.js`；真实任务只保存在受 RLS 保护的数据库，仓库不包含私人日程。

旅行地球仪入口为 `/studio/globe/`，也可点击工作台的地球仪进入。照片按地点保存在 `travel/`；往已有文件夹添加 JPG 后运行 `python tools/build_travel_atlas.py` 更新索引。添加新地点时，先在该脚本的 `LOCATIONS` 中补充中英文名称、国家及地点坐标。修改 `studio/index.html` 后也运行该脚本，保持地球仪直达页同步。照片保持原文件，按选中的地点加载。

1. 在 `index.html` 中按 `about`、`publications`、`education` 等 section ID 定位内容。
2. 添加论文时，复制一个 `<article class="publication">`，填写已核实的标题、作者、发表信息和链接。录用或审稿状态用文字展示。
3. 将引用保存到 `assets/bibtex/引用键.bib`，用 `<a href="assets/bibtex/引用键.bib" data-citation download>[BibTeX]</a>` 引用。点击会复制到剪贴板；浏览器拒绝复制时显示可手动复制的弹窗；禁用 JavaScript 时仍可下载文件。
4. 更新简历时替换 `assets/pdf/XidongWuCV.pdf`。新增图片应填写准确的 `alt` 文本。
5. 页面样式修改放在 `css/site.css`。不要在正文中嵌入另一套 `html/head/body` 文档。

## 验证

访客统计使用作者提供的 MapMyVisitors Globe 代码，已替换旧 ClustrMaps 组件。首页底部的「访客」区块和 Research Studio 页脚的「访客」菜单可打开 [统计面板](https://mapmyvisitors.com/web/1c8np)。首页、工作台和地球仪直达页各自加载同一站点的组件；数据由 MapMyVisitors 保存，登录自己的账号可查看服务提供的详细记录。它显示 IP 推测的地区、访问时间和来源，不能确认访客真实姓名，VPN 等也可能影响地点。组件异步加载，外部服务被拦截时不会影响网页其他功能。工作台内不刷新页面的镜头切换不额外计为一次页面加载。

2026-10-15 修复检查：原 Globe 安装代码的 `d=nyX-HbZJnQf5EJzYS1mOjtKbE6rkg_f0VfdFgGuEn-w` 无法被统计接口正确识别，返回 HTML 并触发 `ERR_BLOCKED_BY_ORB`；官方演示正常，并非服务整体失效。作者重新提供的 Map 安装代码使用 `d=Tn83ecPXDYR7S_JyG92ZdNVBKcnTLERyhBRxkBhcBkw`，该标识也被 Globe 接口接受，返回本站编号 `2250709`（`1c8np`），统计面板已出现真实测试访问。因此三处页面仍加载 `globe.js`，统一使用有效标识；不额外安装隐藏 Map 或图片计数器，避免重复计数。Globe 仍是服务提供的 Beta 组件，不能仅凭该标签判断故障原因。

```bash
python tools/check_site.py
node --check js/citations.js
node --check js/preferences-init.js
node --check js/preferences.js
node --check js/home-bug.js
node --check js/studio.js
node --check js/studio-scene.js
node --check js/studio-room.js
node --check js/studio-sky.js
node --check js/studio-section.js
node --check js/studio-furniture.js
node --check js/studio-exhibits.js
node --check js/studio-entrance.js
node --check js/studio-letter.js
node --check js/studio-animation.js
node --check js/travel-globe.js
node --check js/travel-data.js
```

Python 检查无需第三方依赖，涵盖首页标签闭合、重复 ID、图片说明、本地链接、加载的 CSS 资源和 BibTeX 基本格式。Node 检查用于 JavaScript 语法；Node 不是网站运行依赖。

GitHub Actions 在 push / pull request 时运行同样的检查，不执行发布。外部链接、论文事实、历史笔记和完整 BibTeX 语义需要另行核对。

## 可选：导出 Markdown 笔记

安装 `pypandoc`，并按 [Pandoc 安装说明](https://pandoc.org/installing.html) 安装 Pandoc：

```bash
python -m pip install pypandoc
python tools/md2html.py "minds/md/Support/Git.md" -o "minds/html/Git.html"
```

如果目标文件已存在，确认需要替换后加 `--force`。省略 `-o` 时输出到源文件旁边的同名 `.html`。该工具生成 Pandoc 独立页面，不复刻历史 Typora 导出样式；网站预览和发布不需要此依赖。

## GitHub Pages 发布

维护此仓库现有的 Pages 发布方式。当前远端曾通过 `pages build and deployment` 工作流成功部署；可在仓库 Settings → Pages 核对发布分支和目录。如果按分支发布，首页必须位于配置的发布目录根部。自定义域名同时需要 `CNAME`、DNS 和 Pages 设置一致。

整理记录和待核对项见 [项目检查记录](docs/project-audit.md)。项目来自已有主页模板的 fork；未新增许可证，复用或公开分发时请核对原模板与第三方素材的授权。
