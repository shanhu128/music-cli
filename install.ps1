# Music CLI 全自动安装脚本 (Windows)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "    Music CLI 全自动安装向导" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 创建临时目录
$TEMP_DIR = "$env:TEMP\music-cli-install"
if (-not (Test-Path $TEMP_DIR)) {
    New-Item -ItemType Directory -Path $TEMP_DIR -Force | Out-Null
}

# 检查管理员权限
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "⚠️  建议以管理员身份运行以安装全局依赖" -ForegroundColor Yellow
    Write-Host ""
}

# ========== 1. 检查并安装 Node.js ==========
Write-Host "[1/6] 检查 Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "    ✓ Node.js 已安装: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "    ✗ Node.js 未安装" -ForegroundColor Red
    Write-Host "    正在下载 Node.js 安装程序..." -ForegroundColor Cyan

    $nodeUrl = "https://nodejs.org/dist/latest/node-v22.16.0-x64.msi"
    $nodeInstaller = "$TEMP_DIR\node-installer.msi"

    Write-Host "    下载中: $nodeUrl" -ForegroundColor Gray
    Invoke-WebRequest -Uri $nodeUrl -OutFile $nodeInstaller -UseBasicParsing

    Write-Host "    正在安装 Node.js..." -ForegroundColor Cyan
    Start-Process msiexec -ArgumentList "/i `"$nodeInstaller`" /quiet /norestart" -Wait

    Write-Host "    ✓ Node.js 安装完成" -ForegroundColor Green
    Write-Host "    ⚠️  请重启终端后继续安装" -ForegroundColor Yellow
    pause
    exit 0
}

# ========== 2. 检查并安装 MPV 播放器 ==========
Write-Host ""
Write-Host "[2/6] 检查 MPV 播放器..." -ForegroundColor Yellow
$mpvPaths = @(
    "C:\Program Files\MPV Player\mpv.exe",
    "C:\Program Files (x86)\MPV Player\mpv.exe",
    "$env:LOCALAPPDATA\Programs\mpv.exe"
)
$mpvInstalled = $false
foreach ($path in $mpvPaths) {
    if (Test-Path $path) {
        Write-Host "    ✓ MPV 已安装: $path" -ForegroundColor Green
        $mpvInstalled = $true
        break
    }
}

if (-not $mpvInstalled) {
    Write-Host "    ✗ MPV 未安装" -ForegroundColor Red
    $installMpv = Read-Host "    是否自动安装 MPV? (推荐) (y/n)"

    if ($installMpv -eq 'y' -or $installMpv -eq 'Y') {
        Write-Host "    正在下载 MPV..." -ForegroundColor Cyan
        $mpvUrl = "https://sourceforge.net/projects/mpv-player-windows/files/release/mpv-x86_64-20241202-git-2335587.7z/download"
        $mpvArchive = "$TEMP_DIR\mpv.7z"

        try {
            # 使用 chocolatey 或 winget 安装（更简单）
            if (Get-Command winget -ErrorAction SilentlyContinue) {
                Write-Host "    使用 winget 安装 MPV..." -ForegroundColor Cyan
                winget install -e --id Mpv.Player.Mpv --accept-source-agreements --accept-package-agreements
            } elseif (Get-Command choco -ErrorAction SilentlyContinue) {
                Write-Host "    使用 Chocolatey 安装 MPV..." -ForegroundColor Cyan
                choco install mpv -y
            } else {
                Write-Host "    请手动安装 MPV: https://mpv.io/installation/" -ForegroundColor Yellow
                Start-Process "https://mpv.io/installation/"
            }
            Write-Host "    ✓ MPV 安装完成" -ForegroundColor Green
        } catch {
            Write-Host "    ⚠️  自动安装失败，请手动安装" -ForegroundColor Yellow
            Start-Process "https://mpv.io/installation/"
        }
    } else {
        Write-Host "    ℹ️  跳过 MPV，将使用系统播放器" -ForegroundColor Yellow
    }
}

# ========== 3. 安装 ffmpeg（可选，用于格式转换）==========
Write-Host ""
Write-Host "[3/6] 检查 ffmpeg (可选)..." -ForegroundColor Yellow
if (Get-Command ffmpeg -ErrorAction SilentlyContinue) {
    Write-Host "    ✓ ffmpeg 已安装" -ForegroundColor Green
} else {
    Write-Host "    ℹ️  ffmpeg 未安装（用于音频格式转换）" -ForegroundColor Gray
    $installFfmpeg = Read-Host "    是否安装 ffmpeg? (y/n)"
    if ($installFfmpeg -eq 'y' -or $installFfmpeg -eq 'Y') {
        if (Get-Command winget -ErrorAction SilentlyContinue) {
            winget install -e --id Gyan.ffmpeg -e --accept-source-agreements
        } else {
            Write-Host "    请手动安装: https://ffmpeg.org/download.html" -ForegroundColor Yellow
        }
    }
}

# ========== 4. 安装 npm 依赖 ==========
Write-Host ""
Write-Host "[4/6] 安装 npm 依赖包..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "    ✗ npm install 失败!" -ForegroundColor Red
    pause
    exit 1
}
Write-Host "    ✓ 依赖安装完成" -ForegroundColor Green

# ========== 5. 构建项目 ==========
Write-Host ""
Write-Host "[5/6] 构建项目..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "    ✗ 构建失败!" -ForegroundColor Red
    pause
    exit 1
}
Write-Host "    ✓ 构建完成" -ForegroundColor Green

# ========== 6. 全局安装 ==========
Write-Host ""
Write-Host "[6/6] 全局安装 music 命令..." -ForegroundColor Yellow
try {
    npm link
    Write-Host "    ✓ 全局安装成功!" -ForegroundColor Green
} catch {
    Write-Host "    ⚠️  全局安装失败，可能需要管理员权限" -ForegroundColor Yellow
    Write-Host "    请以管理员身份运行 PowerShell，然后执行: npm link" -ForegroundColor Cyan
}

# ========== 7. 创建配置目录 ==========
Write-Host ""
Write-Host "创建配置目录..." -ForegroundColor Yellow
$configDir = "$env:USERPROFILE\.music-cli"
if (-not (Test-Path $configDir)) {
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null
    New-Item -ItemType Directory -Path "$configDir\cache" -Force | Out-Null
    Write-Host "    ✓ 配置目录已创建: $configDir" -ForegroundColor Green
} else {
    Write-Host "    ✓ 配置目录已存在: $configDir" -ForegroundColor Green
}

# ========== 8. 创建桌面快捷方式 ==========
Write-Host ""
Write-Host "创建桌面快捷方式..." -ForegroundColor Yellow
try {
    $WshShell = New-Object -ComObject WScript.Shell
    $desktop = [Environment]::GetFolderPath("Desktop")
    $shortcut = $WshShell.CreateShortcut("$desktop\Music CLI.lnk")
    $shortcut.TargetPath = "node"
    $shortcut.Arguments = "`"$PSScriptRoot\dist\cli\music.js`""
    $shortcut.WorkingDirectory = $PSScriptRoot
    $shortcut.Description = "Music CLI - 音乐命令行工具"
    $shortcut.Save()
    Write-Host "    ✓ 桌面快捷方式已创建" -ForegroundColor Green
} catch {
    Write-Host "    ℹ️  无法创建桌面快捷方式" -ForegroundColor Gray
}

# ========== 完成 ==========
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "        安装完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "🎵 现在可以使用 music 命令了！" -ForegroundColor Cyan
Write-Host ""
Write-Host "常用命令:" -ForegroundColor White
Write-Host "  music play `"歌曲名`"   - 搜索并播放音乐" -ForegroundColor Gray
Write-Host "  music add `"歌曲名`"    - 添加到队列" -ForegroundColor Gray
Write-Host "  music queue           - 查看队列" -ForegroundColor Gray
Write-Host "  music play-queue      - 播放队列" -ForegroundColor Gray
Write-Host "  music --help          - 查看更多命令" -ForegroundColor Gray
Write-Host ""
Write-Host "测试播放：" -ForegroundColor Cyan
$test = Read-Host "是否现在测试播放? (y/n)"
if ($test -eq 'y' -or $test -eq 'Y') {
    music play "One Less Lonely Girl"
}

# 清理临时文件
Remove-Item -Recurse -Force $TEMP_DIR -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "享受音乐！🎶" -ForegroundColor Green
Write-Host ""
