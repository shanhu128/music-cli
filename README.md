# Music CLI

交互式音乐 CLI 工具 - 支持网易云、YouTube 音乐搜索播放

![Node.js](https://img.shields.io/badge/Node.js->=18.0.0-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

## 功能特性

- 🎵 搜索并播放音乐（网易云免费歌曲库）
- 📋 播放队列管理（持久化存储）
- 🔄 循环播放模式
- 🔊 音量控制
- 💾 自动缓存下载的歌曲
- 🎯 自动过滤 VIP 歌曲
- 🖥️ 跨平台支持（Windows/macOS/Linux）

## 系统要求

| 组件 | 最低版本 | 推荐版本 |
|------|---------|---------|
| Node.js | 18.0.0 | 20.x 或更高 |
| npm | 9.0.0 | 10.x 或更高 |
| MPV 播放器 | 0.35+ | 最新版 |

## 快速开始

### 方式一：自动安装脚本

**Windows (PowerShell):**
```powershell
# 以管理员身份运行
Set-ExecutionPolicy Bypass -Scope Process -Force
.\install.ps1
```

**Linux/macOS:**
```bash
chmod +x install.sh
./install.sh
```

### 方式二：手动安装

```bash
# 1. 克隆或下载项目
cd music-cli

# 2. 安装依赖
npm install

# 3. 构建项目
npm run build

# 4. 全局安装（可选，可在任何目录使用）
npm link
```

## 安装 MPV 播放器

MPV 是推荐的高性能音频播放器。

### Windows
1. 访问 [mpv.io](https://mpv.io/installation/)
2. 下载 Windows 版本
3. 安装到默认路径 `C:\Program Files\MPV Player\`

### macOS
```bash
brew install mpv
```

### Linux
```bash
# Debian/Ubuntu
sudo apt install mpv

# Fedora/RHEL
sudo yum install mpv

# Arch Linux
sudo pacman -S mpv
```

**如果没有安装 MPV**，程序会自动使用系统默认播放器。

## 使用方法

### 基本播放

```bash
# 搜索并播放音乐
music play "One Less Lonely Girl"

# 播放指定歌曲（搜索后选择）
music play "周杰伦 稻香"
```

### 队列管理

```bash
# 添加歌曲到队列
music add "起风了"
music add "野心家"
music add "爱宇宙"

# 查看播放队列
music queue

# 播放队列中所有歌曲
music play-queue

# 循环播放队列（Ctrl+C 退出）
music play-queue-loop
```

### 播放控制

```bash
# 暂停/继续
music pause
music resume

# 下一首/上一首
music next
music prev

# 停止并清空队列
music stop

# 设置音量 (0-100)
music volume 70
```

### 状态查看

```bash
# 查看播放状态
music status

# 查看队列
music queue
```

## 命令参考

| 命令 | 说明 | 示例 |
|------|------|------|
| `play [query]` | 搜索并播放 | `music play "周杰伦"` |
| `add <query>` | 添加到队列 | `music add "稻香"` |
| `queue` | 查看队列 | `music queue` |
| `play-queue` | 播放队列 | `music play-queue` |
| `play-queue-loop` | 循环播放 | `music play-queue-loop` |
| `next` | 下一首 | `music next` |
| `prev` | 上一首 | `music prev` |
| `pause` | 暂停 | `music pause` |
| `resume` | 继续 | `music resume` |
| `stop` | 停止 | `music stop` |
| `volume [0-100]` | 设置音量 | `music volume 80` |
| `status` | 播放状态 | `music status` |

## 配置

### 配置目录

所有配置文件位于 `~/.music-cli/`：

```
~/.music-cli/
├── cache/              # 缓存的音乐文件
├── queue.json          # 播放队列
└── netease_config.json # 网易云账号（可选）
```

### 网易云音乐配置（可选）

如需播放 VIP 歌曲，配置网易云账号：

创建 `~/.music-cli/netease_config.json`:

```json
{
  "musicU": "你的账号token",
  "csrfToken": "你的CSRF token"
}
```

**获取方法：**
1. 登录网易云网页版
2. 打开浏览器开发者工具 (F12)
3. 查看 Cookie 中的 `MUSIC_U` 值

## 部署到其他电脑

### 方法一：打包整个项目

```bash
# 1. 在源电脑上打包
cd C:\雷公电母\music-cli
tar -czf music-cli.tar.gz . --exclude node_modules --exclude dist

# 2. 复制到目标电脑
# 通过 U 盘、网络共享等方式

# 3. 在目标电脑上解压并安装
tar -xzf music-cli.tar.gz
cd music-cli
npm install
npm run build
npm link
```

### 方法二：仅复制必要文件

**需要复制的文件：**
```
music-cli/
├── dist/           # 构建后的文件
├── src/            # 源代码（可选）
├── package.json    # 依赖配置
├── install.ps1     # Windows 安装脚本
└── install.sh      # Linux/macOS 安装脚本
```

**在目标电脑上：**
```bash
npm install
npm run build
npm link
```

### 方法三：使用 npm 发布（推荐）

```bash
# 发布到 npm registry
npm publish

# 在其他电脑安装
npm install -g music-cli
```

## 跨平台注意事项

### Windows
- ✅ MPV 播放器支持（独立窗口运行）
- ✅ 自动降级到 Windows Media Player
- ✅ PowerShell 安装脚本

### macOS
- ✅ MPV 播放器支持
- ✅ Homebrew 安装
- ✅ Unix 兼容路径

### Linux
- ✅ MPV 播放器支持
- ✅ 包管理器安装
- ✅ 完整功能支持

## 故障排除

### MPV 窗口没有打开

**Windows:**
```powershell
# 检查 MPV 是否安装
Get-Command mpv

# 手动测试
"C:\Program Files\MPV Player\mpv.exe" --version
```

**Linux/macOS:**
```bash
which mpv
mpv --version
```

### 播放没有声音

1. 检查系统音量设置
2. 检查 MPV 音频输出：`mpv --audio-device=help`
3. 尝试设置音量：`music volume 100`

### 队列不保存

确保配置目录存在且有写入权限：
```bash
# Windows
Test-Path ~/.music-cli

# Linux/macOS
ls -la ~/.music-cli
```

### 无法播放 VIP 歌曲

部分网易云音乐歌曲需要 VIP 订阅。程序会：
1. 自动过滤 VIP 歌曲
2. 尝试搜索免费翻唱版本
3. 或播放相似歌曲

### npm link 失败

**Windows (以管理员身份运行 PowerShell):**
```powershell
Set-ExecutionPolicy unrestricted
npm link
```

**Linux/macOS:**
```bash
sudo npm link
```

## 开发

```bash
# 开发模式（自动重新编译）
npm run dev

# 监听模式
npm run watch

# 构建
npm run build

# 清除缓存
rm -rf ~/.music-cli/cache/*
```

## 技术栈

- **运行时:** Node.js 18+
- **语言:** TypeScript 5
- **依赖管理:** npm
- **音频播放:** MPV / 系统默认播放器
- **音乐源:** 网易云音乐 API

## 许可证

MIT License - 详见 [LICENSE](LICENSE)

## 贡献

欢迎提交 Issue 和 Pull Request！

## 更新日志

### v1.0.0 (2026-04-21)
- ✅ 基础音乐播放功能
- ✅ 队列管理与持久化
- ✅ MPV 播放器支持
- ✅ 自动缓存下载
- ✅ VIP 歌曲过滤
- ✅ 跨平台支持
