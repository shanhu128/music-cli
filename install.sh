#!/bin/bash
# Music CLI 全自动安装脚本 (Linux/macOS)

set -e

echo "========================================"
echo "    Music CLI 全自动安装向导"
echo "========================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 检测操作系统
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macOS"
    PM="brew"
elif [[ -f /etc/debian_version ]]; then
    OS="Debian/Ubuntu"
    PM="apt"
elif [[ -f /etc/redhat-release ]]; then
    OS="Fedora/RHEL"
    PM="yum"
else
    OS="Linux"
    PM="未知"
fi

# ========== 1. 检查并安装 Node.js ==========
echo -e "${CYAN}[1/6] 检查 Node.js...${NC}"
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "    ${GREEN}✓ Node.js 已安装: $NODE_VERSION${NC}"
else
    echo -e "    ${RED}✗ Node.js 未安装${NC}"
    echo "    正在安装 Node.js..."
    
    if [[ "$OS" == "macOS" ]]; then
        if ! command -v brew &> /dev/null; then
            echo "    请先安装 Homebrew: /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
            exit 1
        fi
        brew install node
    elif [[ "$OS" == "Debian/Ubuntu" ]]; then
        curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [[ "$OS" == "Fedora/RHEL" ]]; then
        sudo dnf install nodejs
    fi
    
    echo -e "    ${GREEN}✓ Node.js 安装完成${NC}"
fi

# ========== 2. 检查并安装 MPV ==========
echo ""
echo -e "${CYAN}[2/6] 检查 MPV 播放器...${NC}"
if command -v mpv &> /dev/null; then
    MPV_VERSION=$(mpv --version | head -n 1)
    echo -e "    ${GREEN}✓ MPV 已安装: $MPV_VERSION${NC}"
else
    echo -e "    ${RED}✗ MPV 未安装${NC}"
    echo -n "    是否自动安装 MPV? (推荐) (y/n): "
    read -r install_mpv
    
    if [[ "$install_mpv" == "y" ]] || [[ "$install_mpv" == "Y" ]]; then
        echo "    正在安装 MPV..."
        
        if [[ "$OS" == "macOS" ]]; then
            brew install mpv
        elif [[ "$OS" == "Debian/Ubuntu" ]]; then
            sudo apt update
            sudo apt install -y mpv
        elif [[ "$OS" == "Fedora/RHEL" ]]; then
            sudo dnf install mpv
        fi
        
        echo -e "    ${GREEN}✓ MPV 安装完成${NC}"
    else
        echo -e "    ${YELLOW}ℹ️  跳过 MPV，将使用系统播放器${NC}"
    fi
fi

# ========== 3. 检查并安装 ffmpeg ==========
echo ""
echo -e "${CYAN}[3/6] 检查 ffmpeg (可选)...${NC}"
if command -v ffmpeg &> /dev/null; then
    echo -e "    ${GREEN}✓ ffmpeg 已安装${NC}"
else
    echo -e "${YELLOW}ℹ️  ffmpeg 未安装（用于音频格式转换）${NC}"
    echo -n "    是否安装 ffmpeg? (y/n): "
    read -r install_ffmpeg
    
    if [[ "$install_ffmpeg" == "y" ]] || [[ "$install_ffmpeg" == "Y" ]]; then
        echo "    正在安装 ffmpeg..."
        
        if [[ "$OS" == "macOS" ]]; then
            brew install ffmpeg
        elif [[ "$OS" == "Debian/Ubuntu" ]]; then
            sudo apt install -y ffmpeg
        elif [[ "$OS" == "Fedora/RHEL" ]]; then
            sudo dnf install ffmpeg
        fi
        
        echo -e "    ${GREEN}✓ ffmpeg 安装完成${NC}"
    fi
fi

# ========== 4. 安装 npm 依赖 ==========
echo ""
echo -e "${CYAN}[4/6] 安装 npm 依赖包...${NC}"
npm install

echo -e "    ${GREEN}✓ 依赖安装完成${NC}"

# ========== 5. 构建项目 ==========
echo ""
echo -e "${CYAN}[5/6] 构建项目...${NC}"
npm run build

echo -e "    ${GREEN}✓ 构建完成${NC}"

# ========== 6. 全局安装 ==========
echo ""
echo -e "${CYAN}[6/6] 全局安装 music 命令...${NC}"
if [[ -w "/usr/local/bin" ]] || sudo -n true 2>/dev/null; then
    sudo npm link
    echo -e "    ${GREEN}✓ 全局安装成功！${NC}"
else
    echo -e "${YELLOW}⚠️  需要 sudo 权限进行全局安装${NC}"
    echo "    请运行: sudo npm link"
fi

# ========== 7. 创建配置目录 ==========
echo ""
echo "创建配置目录..."
CONFIG_DIR="$HOME/.music-cli"
if [ ! -d "$CONFIG_DIR" ]; then
    mkdir -p "$CONFIG_DIR/cache"
    echo -e "    ${GREEN}✓ 配置目录已创建: $CONFIG_DIR${NC}"
else
    echo -e "    ${GREEN}✓ 配置目录已存在: $CONFIG_DIR${NC}"
fi

# ========== 8. 创建启动脚本 ==========
echo ""
echo "创建启动脚本..."
BIN_DIR="$HOME/.local/bin"
if [ ! -d "$BIN_DIR" ]; then
    mkdir -p "$BIN_DIR"
fi

cat > "$BIN_DIR/music" << 'MUSIC_EOF'
#!/bin/bash
cd "$(dirname "$0")/../lib/node_modules/music-cli/"
node dist/cli/music.js "$@"
MUSIC_EOF

chmod +x "$BIN_DIR/music"
echo -e "    ${GREEN}✓ 启动脚本已创建${NC}"

# ========== 完成 ==========
echo ""
echo "========================================"
echo -e "        ${GREEN}安装完成！${NC}"
echo "========================================"
echo ""
echo -e "${CYAN}🎵 现在可以使用 music 命令了！${NC}"
echo ""
echo "常用命令:"
echo "  music play '歌曲名'   - 搜索并播放音乐"
echo "  music add '歌曲名'    - 添加到队列"
echo "  music queue          - 查看队列"
echo "  music play-queue     - 播放队列"
echo "  music --help         - 查看更多命令"
echo ""

# 测试播放
echo -n "是否现在测试播放? (y/n): "
read -r test_play
if [[ "$test_play" == "y" ]] || [[ "$test_play" == "Y" ]]; then
    music play "One Less Lonely Girl" || node dist/cli/music.js play "One Less Lonely Girl"
fi

echo ""
echo -e "${GREEN}享受音乐！🎶${NC}"
echo ""
