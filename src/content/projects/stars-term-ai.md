---
title: Stars TermAI
summary: 面向运维场景的 Windows 智能终端工具，把 SSH 终端、主机监控、远程文件管理和 AI 运维助手整合在一个窗口里。
date: 2026-12-01
tags: ['Rust', 'GPUI', 'SSH', '桌面应用']
cover: '/images/projects/stars-term-ai/terminal.png'
repo: 'https://github.com/s-Ruthless/Stars-TermAI'
featured: true
order: 1
---

## 项目简介

Stars TermAI 是一款面向运维场景的 Windows 智能终端工具，把 SSH 终端、主机监控、远程文件管理和 AI 运维助手整合在一个窗口里，适合日常服务器巡检、故障排查和远程运维。

项目基于 Rust 与 GPUI 构建原生 Windows 桌面界面，界面背后全部接入真实 SSH / PTY、SFTP、本地配置持久化、状态采集与 AI 调用，没有演示数据。当前版本 **1.0.1**，采用 MIT License 开源。

## 界面预览

<div class="shot-grid">
  <figure class="shot shot--wide">
    <img src="/images/projects/stars-term-ai/terminal.png" alt="Stars TermAI 多会话 SSH 终端界面" loading="lazy" width="1322" height="840" />
    <figcaption>多会话 SSH 终端：主机分组列表、会话页签与真实终端交互</figcaption>
  </figure>
  <figure class="shot">
    <img src="/images/projects/stars-term-ai/monitor.png" alt="Stars TermAI 状态监控界面" loading="lazy" width="1322" height="840" />
    <figcaption>状态监控：实时查看 CPU、内存、磁盘、网络与高占用进程</figcaption>
  </figure>
  <figure class="shot">
    <img src="/images/projects/stars-term-ai/file-manager.png" alt="Stars TermAI 远程文件管理界面" loading="lazy" width="1322" height="840" />
    <figcaption>远程文件管理：通过 SFTP 浏览目录、上传下载与右键新建 / 重命名 / 删除</figcaption>
  </figure>
  <figure class="shot">
    <img src="/images/projects/stars-term-ai/ai-assistant.png" alt="Stars TermAI AI 运维助手界面" loading="lazy" width="1322" height="840" />
    <figcaption>AI 运维助手：结合终端上下文给出排查建议并执行命令</figcaption>
  </figure>
  <figure class="shot">
    <img src="/images/projects/stars-term-ai/new-connection.png" alt="Stars TermAI 新建连接弹窗" loading="lazy" width="1322" height="840" />
    <figcaption>新建连接：主机地址、端口、账户密码与分组配置</figcaption>
  </figure>
  <figure class="shot">
    <img src="/images/projects/stars-term-ai/settings.png" alt="Stars TermAI 设置界面" loading="lazy" width="1322" height="840" />
    <figcaption>设置：主题模式、强调色与界面外观即时生效</figcaption>
  </figure>
</div>

## 核心功能

### 多会话 SSH 终端

- 左侧主机列表集中管理服务器连接，支持分组、备注和实时搜索
- 一个会话就是一个独立工作区，可在同一会话内打开多台服务器的终端
- 顶部页签管理多个会话，支持新建、重命名、复制、断开与关闭
- 终端支持中文输入、文本拖选复制、右键粘贴与清空记录
- 支持自动换行开关，关闭后可横向滚动查看长命令
- 支持常用 ANSI 颜色、光标样式切换与终端内搜索
- 右键即可复制选中内容或全部记录，也可把终端输出添加到 AI 对话

### 主机与分组管理

- 新建连接可填写主机地址、端口、登录账户、密码与备注
- 支持选择已有分组或新建分组，密码框可通过小眼睛切换明文 / 密文
- 支持编辑连接、复制主机地址、删除连接与删除分组
- 主机列表可按 IP 或备注搜索并自动展开匹配分组，启动时自动探测在线状态

### 实时状态监控

连接服务器后，右侧「状态监控」实时展示主机名、系统版本、运行时长、CPU 使用率与负载、内存占用、磁盘分区、网络吞吐以及高占用进程。面板展开时自动刷新，窗口失去焦点时暂停采集，减少资源消耗。

### 远程文件管理

右侧「文件管理」通过 SFTP 管理远程服务器文件：浏览远程目录，支持前进、后退与返回上级；支持刷新、上传、下载（含整个目录与多选下载）、重命名和删除；在文件列表或空白处右键均可新建文件、新建文件夹、上传文件或刷新目录。上传下载显示进度并支持取消，覆盖已有文件前会弹出确认提示。

### AI 运维助手

- 支持配置 OpenAI 兼容的接口地址、模型名称与 API Key
- 可将终端选中内容或全部输出作为上下文发送给 AI
- 支持多轮对话与命令执行结果回传，AI 可根据执行结果继续分析
- 提供两种权限模式：**请求批准**下每条命令都需确认；**完全允许**下普通与中风险命令自动执行，达到上限后暂停等待确认
- 高风险与极高风险命令在「完全允许」模式下仍会要求手动确认
- 对话按会话隔离，每个会话拥有独立历史消息、输入草稿与上下文附件，回复支持鼠标选中复制

### 个性化与设置

- 日间 / 夜间主题，支持跟随系统，可自定义强调色
- 支持自定义窗口与终端背景图及透明度
- 可设置终端字体、字号、光标样式与自动换行
- 可调整状态监控刷新间隔与 SSH 连接超时
- 所有设置修改后立即生效并自动保存，恢复默认设置带二次确认

## 下载与安装

- [GitHub Releases](https://github.com/s-Ruthless/Stars-TermAI/releases/latest) 为主发布页，[Gitee Releases](https://gitee.com/s-Ruthless/stars-term-ai/releases) 为国内下载镜像
- 每次发布提供简体中文安装向导的 `Stars-TermAI-Setup-<版本>.exe` 与对应的 `.sha256` 校验文件
- 支持 Windows 10 / 11 x64，默认安装到 `%LOCALAPPDATA%\Programs\Stars Term AI\`，可自定义安装路径，无需管理员权限
- 安装完成页默认勾选「启动 Stars TermAI」；安装包未做代码签名，首次运行可能出现 SmartScreen 提示，点击「更多信息 → 仍要运行」即可

## 自动更新与配置迁移

- 启动后自动检查更新（默认开启，可在设置中关闭），发现新版本弹出更新窗口展示版本对比与更新日志
- 点击「立即更新」后自动下载安装包并校验 SHA256，随后弹出安装进度窗口，无需手动点击即可完成安装并重启到新版本
- 配置可导出为 JSON 备份，默认不包含密码与 API Key，也可勾选导出经 Windows DPAPI 加密的本机凭据
- 导入配置前先预览，支持合并 / 覆盖两种模式，并在导入前自动备份当前配置

## 数据与安全

- 本地数据保存在 `%APPDATA%\StarsTermAI\`，包含 `config.json`、背景图目录、最近 7 天运行日志与更新缓存
- 保存的主机密码与 AI API Key 使用 Windows DPAPI 加密，换 Windows 用户或换机器后无法解密
- 首次连接服务器时记录主机密钥指纹，后续指纹不一致会拒绝连接
- 运行日志不会记录密码、API Key 或完整终端输出

## 技术栈

- **界面**：Rust + GPUI 原生 Windows 桌面应用，自定义标题栏与主题系统
- **连接**：真实 SSH / PTY 终端与 SFTP 文件传输，主机在线探测与系统状态采集
- **AI**：兼容 OpenAI `/chat/completions` 接口，带命令风险分级与执行结果回传
- **发布**：GitHub Actions 构建安装包并同步 Gitee Release，应用内自动更新校验 SHA256

## 当前限制

- 仅支持 SSH 密码认证，暂不支持私钥登录、跳板机与 SSH Agent 转发
- 终端仿真覆盖常用场景，复杂全屏程序（如部分 vim / htop 交互）可能存在兼容性问题
- AI 助手需要兼容 OpenAI `/chat/completions` 接口的服务
- 目前仅提供 Windows 版本，安装包未做代码签名

## 相关链接

- [GitHub 仓库](https://github.com/s-Ruthless/Stars-TermAI) · [Issues](https://github.com/s-Ruthless/Stars-TermAI/issues)
- [Gitee 镜像](https://gitee.com/s-Ruthless/stars-term-ai) · [国内下载](https://gitee.com/s-Ruthless/stars-term-ai/releases)