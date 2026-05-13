#!/usr/bin/env node
/**
 * Extract NetEase Music credentials from existing browser session
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import os from 'os';

async function extractFromExistingSession() {
    console.log('🔍 正在查找网易云音乐登录状态...');

    // Try to use existing Chrome user data
    const possiblePaths = [
        path.join(os.homedir(), 'AppData/Local/Google/Chrome/User Data'),
        path.join(os.homedir(), 'AppData/Local/Microsoft/Edge/User Data'),
    ];

    let browser;
    let context;

    for (const userDataDir of possiblePaths) {
        try {
            if (fs.existsSync(userDataDir)) {
                console.log(`📁 尝试使用: ${userDataDir}`);

                browser = await chromium.launchPersistentContext(userDataDir, {
                    headless: false,
                    channel: userDataDir.includes('Chrome') ? 'chrome' : 'msedge',
                    args: ['--disable-extensions'],
                });

                // Check if NetEase Music is logged in
                const page = await browser.newPage();
                await page.goto('https://music.163.com', { waitUntil: 'networkidle' });

                // Wait a bit for page to load
                await page.waitForTimeout(3000);

                // Check login status
                const isLoggedIn = await page.evaluate(() => {
                    const loginBtn = document.querySelector('a[href*="login"]');
                    return !loginBtn || document.querySelector('.txt.user') !== null;
                });

                if (isLoggedIn) {
                    console.log('✅ 检测到已登录状态!');

                    // Extract cookies
                    const cookies = await page.context().cookies();
                    console.log(`🍪 获取到 ${cookies.length} 个 cookies`);

                    // Extract localStorage
                    const localStorage = await page.evaluate(() => {
                        const items = {};
                        for (let i = 0; i < localStorage.length; i++) {
                            const key = localStorage.key(i);
                            items[key] = localStorage.getItem(key);
                        }
                        return items;
                    });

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

                await browser.close();
            }
        } catch (error) {
            console.log(`❌ ${userDataDir} 失败: ${error.message}`);
        }
    }

    // Fallback: Try manual login
    console.log('🔄 未找到已登录状态，尝试手动登录...');
    return await manualLogin();
}

async function manualLogin() {
    console.log('🌐 请在浏览器中登录网易云音乐...');

    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://music.163.com');

    console.log('⏳ 等待登录...');
    console.log('📝 登录后脚本将自动继续...');

    // Poll for login status
    for (let i = 0; i < 60; i++) { // Wait up to 60 seconds
        await page.waitForTimeout(1000);

        const isLoggedIn = await page.evaluate(() => {
            return document.querySelector('.txt.user') !== null ||
                   document.querySelector('a[href*="logout"]') !== null;
        });

        if (isLoggedIn) {
            console.log('✅ 检测到登录!');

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

            const credentials = {
                cookies: cookies,
                musicU: musicU,
                timestamp: new Date().toISOString()
            };

            const configDir = path.join(os.homedir(), '.music-cli');
            if (!fs.existsSync(configDir)) {
                fs.mkdirSync(configDir, { recursive: true });
            }

            const configFile = path.join(configDir, 'netease_config.json');
            fs.writeFileSync(configFile, JSON.stringify(credentials, null, 2), 'utf-8');

            console.log(`✅ 凭证已保存到: ${configFile}`);

            await browser.close();
            return credentials;
        }
    }

    console.log('❌ 登录超时');
    await browser.close();
    return null;
}

extractFromExistingSession().catch(console.error);
