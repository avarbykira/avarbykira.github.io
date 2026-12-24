# 水母公园 Jellypark

站点使用 Astro 静态构建，原有 GitHub Actions 会在推送到 main 后部署 dist 到 GitHub Pages。用 Obsidian 直接打开仓库里的 [vault](vault/) 文件夹即可编辑。工作区、插件和回收站不进 Git。

## 写文章

1. 在 `vault/blog/` 下新建 Markdown 文件，例如 `rainy-day.md`。文件名手动取，网址为 `/blog/rainy-day/`。移动文件夹不影响网址，改文件名会改变网址。文章文件名须唯一，纯数字留给分页。
2. 安装并启用 Templater，在每台设备的插件设置中开启 **Trigger Templater on new file creation**。`blog/` 下的新建空笔记会自动填入精确到秒的 `created`，并留空 `published`。也可用命令面板的 **Templates: Insert template** 插入[内置文章模板「文章」](vault/_templates/文章.md)。
3. 填好 `title` 后写正文。准备发布时填写 `published`，例如 `2026-12-22T21:04:37`，也可只填到分钟或只填日期。模板取本机时间，网站按上海时间解析无时区的时间。未来文章在发布时间前不会进入网站或 RSS。本地开发服务会到点更新，线上静态站需在到点后重新构建部署。想加入首页精选时可加 `featured: true`，无 AI 创作标记用 `aiFree: true`，更新日期用 `updated`。文章预览和 RSS 摘要统一取正文前 80 个字符，超出时加省略号。附件默认保存在 [attachments](vault/attachments/)。
4. 检查本地预览，把文章和图片一起提交。**公开仓库里已提交的草稿、归档和原图仍可被访问**。私人材料请留在仓库外。图片生成的网页版本会去掉 EXIF，音频按原文件发布。

固定页面放在 [pages](vault/pages/)，`now.md` 对应 `/now/`，统一维护近况、自我介绍和联系方式。原 Projects 内容备份在 [归档](vault/_archive/projects/)，不生成页面。

### 草稿和标签

在 Obsidian 打开[草稿](vault/草稿.md)，用内置搜索查看 `blog/` 下所有 `published` 留空的文章。旧草稿的原有日期保存在 `legacyDate`，可供日后核对。标签使用 `tags` 属性，可以添加多个，例如 `health`（健康）、`habit`（习惯）和 `blog`（博客）。标签页会收录公开文章使用的全部主题。

### 双链和相册

用 `[[slow-down]]`、`[[slow-down|慢下来]]`、`[[blog-questions#为什么写博客]]` 引用已发布文档，也可以匹配标题和 aliases。未发布目标只显示文字。文末自动显示反向链接。代码示例不转换。

普通图片使用 `![[rain.jpg]]` 或 `![雨天](../attachments/rain.jpg)`。要加入相册，用一个 Callout 包一张本地图片，多个 Callout 之间留空行。正文与相册共享下方的纯文字图注。

```md
> [!gallery]
> ![[rain.jpg]]
>
> 下班路上，雨刚停。
```

参考[两张水母画](vault/blog/jellyfish-by-zyn.md)。相册仅收录公开博文里的标记图片，RSS 随原文发送一次。

### 下载附件

把文件放进 `vault/attachments/`，在文章里用不带感叹号的双链。例如 [RSS 文章](vault/blog/why-i-use-rss.md) 中的写法如下。

```md
[[Subscriptions-OnMyMac.opml|下载我的 OPML 订阅文件]]
```

Obsidian 按本地附件打开，网站生成带 download 属性的链接，RSS 使用完整网址。只复制公开笔记引用的文件。子目录下同名文件需写完整路径，如 `[[attachments/suzhou/map.pdf|下载地图]]`。也可以用 `[下载地图](../attachments/suzhou/map.pdf)`。图像嵌入用 `![[照片.jpg]]`，下载原图用 `[[照片.jpg|下载原图]]`，后者保留文件中的元数据。

用 `![[录音.mp3]]` 或 `![[街景.mp4]]` 在文章内嵌入原生播放器。普通附件双链提供下载。引用 `music/` 中的曲目时，`[[music/Mixing/zhuzhenfangqing.mp3]]` 打开单曲页，加 `!` 可在正文内播放。

## 音乐

把可公开的音频放到 `vault/music/播放列表名/` 下。支持 MP3、M4A、OGG、WAV、FLAC、Opus，实际播放能力取决于浏览器。自动读取内嵌信息，缺标题用文件名，缺封面可用同目录的 cover.jpg、cover.png 或 cover.webp。无封面时显示唱片。文件名和列表路径决定单曲地址，建议保持稳定。使用下划线开头的目录可以跳过扫描。

## 修改站点

- 首页的区块顺序和间距在 [src/pages/index.astro](src/pages/index.astro)，欢迎语在 [src/data/site-config.ts](src/data/site-config.ts)。
- [文章页](src/pages/blog/[id].astro)负责正文和页尾布局，[PostMetadata.astro](src/components/PostMetadata.astro)负责日期和 Free Range 标签。站内标签、RSS 和长图共用[声明文案](src/data/free-range-writing.ts)。
- 照片墙预览和相册共用 [PhotoWall.astro](src/components/PhotoWall.astro)，播放器在 [Player.astro](src/components/Player.astro)。

## 本地检查

使用 Node.js 24 和 pnpm 11.1.2。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

构建先把公开内容转换到本地缓存 `.jellypark/`，再生成 `dist/` 并检查站内链接。直接编辑 vault 原件，不要编辑上述生成目录。
