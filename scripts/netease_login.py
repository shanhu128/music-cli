#!/usr/bin/env python3
"""
Extract NetEase Music API credentials using Playwright
"""
import asyncio
import json
import os
from playwright.async_api import async_playwright

async def extract_netease_credentials():
    """Extract NetEase Music cookies and API key from logged-in session"""

    async with async_playwright() as p:
        # Launch browser
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()
        page = await context.new_page()

        print("🌐 正在打开网易云音乐...")

        # Navigate to NetEase Music
        await page.goto('https://music.163.com')

        print("⏳ 请确认已登录...")
        print("📝 如果未登录，请在浏览器中登录")
        print("⏎ 登录完成后按 Enter 继续...")

        # Wait for user to press Enter
        input()

        # Extract all cookies
        cookies = await context.cookies()
        print(f"✅ 获取到 {len(cookies)} 个 cookies")

        # Extract localStorage data
        local_storage = await page.evaluate('''() => {
            const items = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                items[key] = localStorage.getItem(key);
            }
            return items;
        }''')

        # Extract important credentials
        music_u = local_storage.get('MUSIC_U', '')
        netease_timers = local_storage.get('__nm__s_', '')

        credentials = {
            'cookies': cookies,
            'music_u': music_u,
            'netease_timers': netease_timers,
            'user_profile': local_storage.get('user-profile', '')
        }

        # Save credentials to file
        config_dir = os.path.expanduser('~/.music-cli')
        os.makedirs(config_dir, exist_ok=True)

        config_file = os.path.join(config_dir, 'netease_config.json')
        with open(config_file, 'w', encoding='utf-8') as f:
            json.dump(credentials, f, indent=2, ensure_ascii=False)

        print(f"✅ 凭证已保存到: {config_file}")
        print(f"🎵 MUSIC_U: {music_u[:20]}..." if music_u else "❌ 未找到 MUSIC_U")

        await browser.close()

        return credentials

if __name__ == '__main__':
    asyncio.run(extract_netease_credentials())
