# Music CLI - 快速入门

## 项目已创建完成！

项目位置: `C:\雷公电母\music-cli`

## 快速开始

### 1. 安装依赖

```bash
cd "C:\雷公电母\music-cli"
npm install
```

### 2. 构建项目

```bash
npm run build
```

### 3. 测试运行

```bash
# 播放本地音乐（需要先有音乐文件）
node dist/cli/music.js play "song name"

# 或使用开发模式
npm run dev play "song name"
```

## 系统依赖

### 必需：MPV 播放器

Windows:
```bash
choco install mpv
```

macOS:
```bash
brew install mpv
```

Linux:
```bash
sudo apt install mpv
```

### 可选：yt-dlp（YouTube音乐）

```bash
pip install yt-dlp
```

### 可选：LiteRT-LM（AI功能）

```bash
uv tool install litert-lm
```

## 命令示例

```bash
# 播放YouTube音乐
music play "周杰伦 稻香"

# 播放本地音乐
music play --local "song name"

# 播放控制
music pause    # 暂停
music resume   # 继续
music next     # 下一首
music prev     # 上一首
music stop     # 停止

# 音量控制
music volume 80

# 队列管理
music add "邓紫棋 光年之外"
music queue

# AI命令
music ai "来点轻松的音乐"
music ai "大声点"

# 扫描本地音乐库
music scan
music scan "/path/to/music"
```

## Claude Code 集成

Music Skill 已安装到 Claude Code，可以直接使用：

```
/music play "歌曲名"
/music pause
/music next
```

## 项目结构

```
music-cli/
├── src/
│   ├── agents/           # AI代理集成
│   │   ├── litert.ts     # LiteRT-LM集成
│   │   └── goose.agent.ts # Goose Agent集成
│   ├── core/             # 核心功能
│   │   ├── player.ts     # 音乐播放器
│   │   ├── queue.ts      # 播放队列
│   │   └── intent.ts     # 意图解析
│   ├── sources/          # 音乐来源
│   │   ├── local.ts      # 本地文件
│   │   └── youtube.ts    # YouTube
│   ├── types/            # 类型定义
│   │   └── index.ts
│   └── cli/              # CLI工具
│       └── music.ts      # 主命令
├── package.json
├── tsconfig.json
├── README.md
└── install.sh
```

## 配置

创建配置文件 `~/.music-cli/config.json`:

```json
{
  "musicDir": "./music",
  "defaultSource": "youtube",
  "volume": 70
}
```

## 故障排除

### MPV未找到
```
错误: Failed to start MPV
解决: 安装MPV播放器
```

### yt-dlp失败
```
错误: yt-dlp failed
解决: pip install -U yt-dlp
```

### LiteRT-LM不可用
```
警告: LiteRT-LM 未安装
影响: 语音和高级AI功能不可用
```

## 下一步

1. 准备音乐文件（本地或使用YouTube）
2. 安装MPV播放器
3. 运行 `npm install && npm run build`
4. 开始播放音乐！

---

**技术栈**: Node.js + TypeScript + MPV + yt-dlp + LiteRT-LM + Goose Agent
