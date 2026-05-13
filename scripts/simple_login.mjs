#!/usr/bin/env node
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import os from 'os';

async function simpleLogin() {
    console.log('🌐 正在打开网易云音乐...\n');
    console.log('📝 请在浏览器中登录（如果还未登录）');
    console.log('⏳ 登录后，脚本将自动提取凭证...\n');

    const browser = await chromium.launch({
        headless: false,
        args: ['--start-maximized']
    });

    const context = await browser.newContext({
        viewport: null // Use full viewport
    });

    const page = await context.newPage();

    // Navigate to NetEase Music
    await page.goto('https://music.163.com');

    // Wait for page load
    await page.waitForLoadState('networkidle');

    // Check for login status every 2 seconds
    console.log('⏳ 正在检测登录状态...');

    let loggedIn = false;
    for (let i = 0; i < 60; i++) {
        await page.waitForTimeout(2000);

        // Check if logged in by looking for user info
        const userInfo = await page.evaluate(() => {
            const userBtn = document.querySelector('a[href*="login"]');
            const userLink = document.querySelector('a.head-link');
            const userName = document.querySelector('.txt.user');
            return {
                hasLoginBtn: !!userBtn,
                hasUserLink: !!userLink,
                hasUserName: !!userName,
                userName: userName?.textContent
            };
        });

        console.log(`   检测中... (${i + 1}/60)`);

        // If we have user link and no login button, user is logged in
        if (userInfo.hasUserLink && !userInfo.hasLoginBtn) {
            loggedIn = true;
            console.log(`\n✅ 检测到登录! 用户: ${userInfo.userName || '未知'}\n`);
            break;
        }

        // Also check localStorage for MUSIC_U
        const musicU = await page.evaluate(() => {
            return localStorage.getItem('MUSIC_U') || '';
        });

        if (musicU && musicU.length > 20) {
            loggedIn = true;
            console.log('\n✅ 检测到登录凭证!\n');
            break;
        }
    }

    if (loggedIn) {
        // Extract all data
        const cookies = await context.cookies();
        const localStorage = await page.evaluate(() => {
            const items = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                items[key] = localStorage.getItem(key);
            }
            return items;
        });

        const musicU = localStorage['MUSIC_U'] || '';
        const csrfToken = localStorage['__csrf'] || '';
        const userProfile = localStorage['user-profile'] || '';

        console.log(`📊 提取的数据:`);
        console.log(`   - Cookies: ${cookies.length} 个`);
        console.log(`   - MUSIC_U: ${musicU ? musicU.substring(0, 30) + '...' : '未找到'}`);
        console.log(`   - __csrf: ${csrfToken || '未找到'}`);

        const credentials = {
            musicU: musicU,
            csrfToken: csrfToken,
            cookies: cookies,
            localStorage: localStorage,
            timestamp: new Date().toISOString()
        };

        // Save to file
        const configDir = path.join(os.homedir(), '.music-cli');
        if (!fs.existsSync(configDir)) {
            fs.mkdirSync(configDir, { recursive: true });
        }

        const configFile = path.join(configDir, 'netease_config.json');
        fs.writeFileSync(configFile, JSON.stringify(credentials, null, 2), 'utf-8');

        console.log(`\n✅ 凭证已保存到: ${configFile}`);
        console.log('\n🎉 现在可以使用 music play 命令播放音乐了!');
    } else {
        console.log('\n❌ 未检测到登录，请稍后再试');
    }

    console.log('\n按任意键关闭浏览器...');
    await page.waitForTimeout(3000);

    await browser.close();
}

simpleLogin().catch(err => {
    console.error('错误:', err);
    process.exit(1);
});
