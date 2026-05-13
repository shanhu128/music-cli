#!/usr/bin/env node
/**
 * Extract NetEase Music API credentials using Playwright
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import os from 'os';
import readline from 'readline';

async function extractNetEaseCredentials() {
    console.log('🌐 正在打开网易云音乐...');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Navigate to NetEase Music
    await page.goto('https://music.163.com');

    console.log('⏳ 请确认已登录...');
    console.log('📝 如果未登录，请在浏览器中登录');
    console.log('⏎ 登录完成后按 Enter 继续...');

    // Wait for user input
    await waitForEnter();

    // Extract all cookies
    const cookies = await context.cookies();
    console.log(`✅ 获取到 ${cookies.length} 个 cookies`);

    // Extract localStorage
    const localStorage = await page.evaluate(() => {
        const items = {};
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            items[key] = localStorage.getItem(key);
        }
        return items;
    });

    // Extract important credentials
    const musicU = localStorage['MUSIC_U'] || '';
    const userProfile = localStorage['user-profile'] || '';

    const credentials = {
        cookies: cookies,
        musicU: musicU,
        userProfile: userProfile ? JSON.parse(userProfile) : null,
        timestamp: new Date().toISOString()
    };

    // Save credentials
    const configDir = path.join(os.homedir(), '.music-cli');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
    }

    const configFile = path.join(configDir, 'netease_config.json');
    fs.writeFileSync(configFile, JSON.stringify(credentials, null, 2), 'utf-8');

    console.log(`✅ 凭证已保存到: ${configFile}`);
    console.log(`🎵 MUSIC_U: ${musicU.substring(0, 20)}...`);

    await browser.close();

    return credentials;
}

function waitForEnter() {
    return new Promise((resolve) => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        rl.question('', () => {
            rl.close();
            resolve();
        });
    });
}

extractNetEaseCredentials().catch(console.error);
