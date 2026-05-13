# Music CLI 便携版打包工具 (Windows)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Music CLI 便携版打包工具" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$OUTPUT_DIR = "music-cli-portable"
$VERSION = (node -p "require('./package.json').version")

Write-Host "正在创建便携版 v$VERSION..." -ForegroundColor Yellow

# 创建输出目录
if (Test-Path $OUTPUT_DIR) {
    Remove-Item -Recurse -Force $OUTPUT_DIR
}
New-Item -ItemType Directory -Path $OUTPUT_DIR -Force | Out-Null

# 复制必要文件
Write-Host "复制文件..." -ForegroundColor Yellow
Copy-Item -Recurse -Force dist $OUTPUT_DIR\
Copy-Item -Recurse -Force src $OUTPUT_DIR\
Copy-Item -Force package.json $OUTPUT_DIR\
if (Test-Path package-lock.json) {
    Copy-Item -Force package-lock.json $OUTPUT_DIR\
}
Copy-Item -Force README.md $OUTPUT_DIR\
Copy-Item -Force install.ps1 $OUTPUT_DIR\
Copy-Item -Force install.sh $OUTPUT_DIR\

# 创建快速安装说明
@"
Music CLI 快速安装指南
======================

1. 安装 Node.js (如果未安装)
   访问: https://nodejs.org/
   下载并安装 LTS 版本

2. 以管理员身份运行 PowerShell

3. 运行安装脚本:
     Set-ExecutionPolicy Bypass -Scope Process -Force
     .\install.ps1

4. 开始使用:
     music play "歌曲名"

详细说明请查看 README.md
"@ | Out-File -FilePath "$OUTPUT_DIR\快速安装.txt" -Encoding UTF8

# 创建启动脚本
@"
@echo off
cd /d "%~dp0"
node dist\cli\music.js %*
"@ | Out-File -FilePath "$OUTPUT_DIR\music.bat" -Encoding ASCII

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  打包完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "便携版位置: $OUTPUT_DIR" -ForegroundColor Cyan
Write-Host ""
Write-Host "部署到其他电脑的步骤：" -ForegroundColor White
Write-Host "1. 将 $OUTPUT_DIR 文件夹复制到目标电脑" -ForegroundColor White
Write-Host "2. 在目标电脑运行: npm install" -ForegroundColor White
Write-Host "3. 运行: npm run build" -ForegroundColor White
Write-Host "4. 享受音乐！" -ForegroundColor Green
Write-Host ""
Write-Host "提示: 可以直接复制整个文件夹到 U 盘" -ForegroundColor Yellow
Write-Host ""

# 询问是否打开文件夹
$open = Read-Host "是否打开便携版文件夹? (y/n)"
if ($open -eq 'y' -or $open -eq 'Y') {
    Start-Process explorer $OUTPUT_DIR
}
