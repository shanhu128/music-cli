#!/usr/bin/env node
/**
 * Manual NetEase Music credential setup
 */
import fs from 'fs';
import path from 'path';
import os from 'os';
import readline from 'readline';

async function manualSetup() {
    console.log('🎵 网易云音乐手动凭证配置\n');

    console.log('📝 获取 MUSIC_U 的步骤：');
    console.log('1. 打开浏览器，访问 https://music.163.com');
    console.log('2. 确保已登录');
    console.log('3. 按 F12 打开开发者工具');
    console.log('4. 切换到 Console (控制台) 标签');
    console.log('5. 输入: localStorage.getItem("MUSIC_U")');
    console.log('6. 复制显示的值\n');

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const musicU = await question('请粘贴 MUSIC_U 值: ', rl);

    if (!musicU || musicU.length < 10) {
        console.log('❌ 无效的 MUSIC_U 值');
        rl.close();
        return;
    }

    const credentials = {
        musicU: musicU.trim(),
        timestamp: new Date().toISOString()
    };

    // Save credentials
    const configDir = path.join(os.homedir(), '.music-cli');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }

    const configFile = path.join(configDir, 'netease_config.json');
    fs.writeFileSync(configFile, JSON.stringify(credentials, null, 2), 'utf-8');

    console.log(`\n✅ 凭证已保存到: ${configFile}`);
    console.log(`🎵 MUSIC_U: ${musicU.substring(0, 20)}...`);
    console.log('\n现在可以使用 music play 命令播放音乐了!');

    rl.close();
}

function question(query, rl) {
    return new Promise(resolve => {
        rl.question(query, resolve);
    });
}

manualSetup().catch(console.error);
