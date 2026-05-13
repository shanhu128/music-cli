# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 常用命令

```bash
npm install          # 安装依赖
npm run build        # TypeScript 编译 (tsc)
npm run dev          # 开发模式 (ts-node 直接运行)
npm run watch        # 监听模式自动编译
npm run start        # 运行编译后的 CLI
npm link             # 全局安装到系统（可在任何目录使用 music 命令）
```

## 架构

```
src/
├── cli/music.ts        # Commander.js CLI 入口，所有命令定义和 play-queue 循环
├── core/
│   ├── player.ts       # MusicPlayer — 产生 MPV/Windows 播放器进程，管理播放状态
│   ├── queue.ts        # PlayQueue — 持久化队列到 ~/.music-cli/queue.json
│   └── intent.ts       # IntentParser — 自然语言命令解析
├── sources/
│   ├── netease.ts      # 网易云源 — 搜索、下载、缓存到 ~/.music-cli/cache/
│   ├── youtube.ts      # YouTube/yt-dlp 源
│   └── local.ts        # 本地文件系统源
├── agents/
│   ├── litert.ts       # LiteRT-LM AI 代理
│   └── goose.agent.ts  # Goose AI 代理
└── types/index.ts      # Track、PlayerState、MusicIntent 类型定义
```

### 两个独立的队列系统

系统中存在两层队列，**它们互不通信**：

1. **`PlayQueue`** (`core/queue.ts`) — 用户面向的持久化队列，支持 `music add`、`music play-queue`。持久化到磁盘。
2. **`MusicPlayer.state.queue`** (`core/player.ts`) — 内部播放器队列，由 `playNext()` 方法消费。`play-queue` 命令不使用此队列。

`play-queue` / `play-queue-loop` 通过 `while` 循环手动遍历 `PlayQueue`，每次迭代调用 `await playTrack()`。

### Windows 播放流程（关键）

在 Windows 上，`MusicPlayer.play()` → `playWithMPV()`。后者通过 `Start-Process -Wait` 产生 PowerShell 启动 MPV。PowerShell 会阻塞直到 MPV 进程退出，从而在 MPV 退出后 Promise 才会解析。这使得 `play-queue` 中的 `await playTrack()` 能够正确阻塞以等待每首歌曲播放完成。

`MusicPlayer.stop()` 会杀死 `this.mpvProcess`（PowerShell 进程），并将 `taskkill /F /IM mpv.exe` 作为后备，以确保 MPV 被彻底终止。

### 播放链路

```
CLI 命令 → playTrack() → source.getStreamUrl() (缓存) → player.play() → playWithMPV()
                                                                              └── 后备方案: playWithWindowsPlayer()
```

`playTrack()` 在每次播放前刷新流媒体 URL（YouTube/网易云），因为 URL 可能会过期。对于网易云源，缓存处理在 `getStreamUrl()` 内部进行。
