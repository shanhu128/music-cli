#!/usr/bin/env python3
"""
Extract NetEase Music credentials using Playwright
"""
import asyncio
import json
import os
import sys

try:
    from playwright.async_api import async_playwright
except ImportError:
    print("Installing playwright...")
    os.system("pip install playwright")
    from playwright.async_api import async_playwright

async def main():
    print("🌐 正在打开网易云音乐...\n")
    print("📝 请在浏览器中确认登录状态")
    print("⏳ 正在提取凭证...\n")

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context()
        page = await context.new_page()

        try:
            await page.goto('https://music.163.com', timeout=30000)
        except:
            print("⚠️ 页面加载超时，继续尝试...")

        # Wait for user to confirm login
        print("请确认浏览器已显示网易云音乐并已登录")
        print("按 Enter 继续提取凭证...")

        # Wait for a moment
        await asyncio.sleep(5)

        # Extract localStorage
        local_storage = await page.evaluate('''() => {
            const items = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                items[key] = localStorage.getItem(key);
            }
            return items;
        }''')

        # Extract cookies
        cookies = await context.cookies()

        # Get important values
        music_u = local_storage.get('MUSIC_U', '')
        csrf_token = local_storage.get('__csrf', '')
        user_profile = local_storage.get('user-profile', '')

        print(f"\n📊 提取结果:")
        print(f"   - Cookies: {len(cookies)} 个")
        print(f"   - MUSIC_U: {music_u[:30] if music_u else '未找到'}...")
        print(f"   - __csrf: {csrf_token or '未找到'}")

        credentials = {
            'musicU': music_u,
            'csrfToken': csrf_token,
            'cookies': cookies,
            'localStorage': local_storage,
            'timestamp': str(asyncio.get_event_loop().time())
        }

        # Save credentials
        config_dir = os.path.expanduser('~/.music-cli')
        os.makedirs(config_dir, exist_ok=True)

        config_file = os.path.join(config_dir, 'netease_config.json')
        with open(config_file, 'w', encoding='utf-8') as f:
            json.dump(credentials, f, indent=2, ensure_ascii=False)

        print(f"\n✅ 凭证已保存到: {config_file}")

        print("\n浏览器将在 5 秒后关闭...")
        await asyncio.sleep(5)

        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
