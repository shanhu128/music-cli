#!/bin/bash
# 部署到其他电脑的打包脚本

echo "========================================"
echo "  Music CLI 便携版打包工具"
echo "========================================"
echo ""

OUTPUT_DIR="music-cli-portable"
VERSION=$(node -p "require('./package.json').version")

echo "正在创建便携版 v${VERSION}..."

# 创建输出目录
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR"

# 复制必要文件
echo "复制文件..."
cp -r dist "$OUTPUT_DIR/"
cp -r src "$OUTPUT_DIR/"
cp package.json "$OUTPUT_DIR/"
cp package-lock.json "$OUTPUT_DIR/" 2>/dev/null || true
cp README.md "$OUTPUT_DIR/"
cp install.ps1 "$OUTPUT_DIR/"
cp install.sh "$OUTPUT_DIR/"
chmod +x "$OUTPUT_DIR/install.sh"

# 创建快速安装说明
cat > "$OUTPUT_DIR/快速安装.txt" << 'EOF'
Music CLI 快速安装指南
======================

1. 安装 Node.js (如果未安装)
   Windows: https://nodejs.org/
   下载并安装 LTS 版本

2. 打开终端/命令行

3. 运行安装脚本:
   Windows PowerShell:
     Set-ExecutionPolicy Bypass -Scope Process -Force
     .\install.ps1

   Linux/macOS:
     chmod +x install.sh
     ./install.sh

4. 开始使用:
   music play "歌曲名"

详细说明请查看 README.md
EOF

# 创建启动脚本（Windows）
cat > "$OUTPUT_DIR/music.bat" << 'EOF'
@echo off
node "%~dp0dist\cli\music.js" %*
EOF

# 创建启动脚本（Linux/macOS）
cat > "$OUTPUT_DIR/music.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")"
node dist/cli/music.js "$@"
EOF
chmod +x "$OUTPUT_DIR/music.sh"

# 打包
echo ""
echo "正在打包..."
if command -v tar &> /dev/null; then
    tar -czf "music-cli-v${VERSION}-portable.tar.gz" "$OUTPUT_DIR"
    echo "✓ 已创建: music-cli-v${VERSION}-portable.tar.gz"
fi

if command -v zip &> /dev/null; then
    zip -rq "music-cli-v${VERSION}-portable.zip" "$OUTPUT_DIR"
    echo "✓ 已创建: music-cli-v${VERSION}-portable.zip"
fi

echo ""
echo "========================================"
echo "  打包完成！"
echo "========================================"
echo ""
echo "便携版位置: $OUTPUT_DIR"
echo ""
echo "部署到其他电脑的步骤："
echo "1. 将 $OUTPUT_DIR 文件夹复制到目标电脑"
echo "2. 在目标电脑运行: npm install"
echo "3. 运行: npm run build"
echo "4. 享受音乐！"
echo ""
