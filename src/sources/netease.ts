import { Track, MusicSource } from '../types/index.js';
import { spawn } from 'child_process';
import { createWriteStream } from 'fs';
import { mkdir, readFile } from 'fs/promises';
import path from 'path';
import { homedir } from 'os';

const API_BASE = 'https://music.163.com/api';
const CACHE_DIR = path.join(homedir(), '.music-cli', 'cache');
const CONFIG_FILE = path.join(homedir(), '.music-cli', 'netease_config.json');

export class NetEaseSource implements MusicSource {
  private cacheDir: string;
  private musicU: string = '';
  private csrfToken: string = '';
  private credentialsLoaded: boolean = false;

  constructor() {
    this.cacheDir = CACHE_DIR;
    this.ensureCacheDir();
  }

  private async ensureCredentialsLoaded(): Promise<void> {
    if (this.credentialsLoaded) return;

    try {
      const configContent = await readFile(CONFIG_FILE, 'utf-8');
      const config = JSON.parse(configContent);
      this.musicU = config.musicU || '';
      this.csrfToken = config.csrfToken || '';
      this.credentialsLoaded = true;
    } catch (error) {
      console.warn('Failed to load NetEase credentials:', error);
      this.credentialsLoaded = true;
    }
  }

  private async ensureCacheDir(): Promise<void> {
    try {
      await mkdir(this.cacheDir, { recursive: true });
    } catch (error) {
      // Ignore if directory exists
    }
  }

  private async getEncryptedId(id: string): Promise<string> {
    // NetEase uses encrypted ID for song URLs
    // This is a simplified version - real implementation uses AES encryption
    return btoa(id).replace(/\//g, '_').replace(/\+/g, '-');
  }

  async search(query: string): Promise<Track[]> {
    await this.ensureCredentialsLoaded();

    try {
      const csrfToken = this.csrfToken || '';
      const response = await fetch(`${API_BASE}/search/get/web?csrf_token=`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': `MUSIC_U=${this.musicU};`,
        },
        body: new URLSearchParams({
          s: query,
          type: '1',
          offset: '0',
          limit: '20',  // Get more results for fallback
        }).toString(),
      });

      const data = await response.json() as any;
      const results: Track[] = [];

      if (data.result?.songs) {
        for (const song of data.result.songs) {
          // Filter out VIP-only songs (fee: 1 means VIP required)
          if (song.fee !== 1) {
            results.push({
              id: String(song.id),
              title: song.name,
              artist: song.artists?.map((a: any) => a.name).join(', '),
              duration: song.duration / 1000,
              source: 'netease' as any,
            });
          }
        }
      }

      return results;
    } catch (error) {
      console.error('NetEase search error:', error);
      return [];
    }
  }

  async getStreamUrl(track: Track): Promise<string> {
    await this.ensureCredentialsLoaded();

    const cachePath = path.join(this.cacheDir, `${track.id}.mp3`);

    // Check if already cached and valid
    const fs = await import('fs/promises');
    try {
      await fs.access(cachePath);
      // Verify it's a valid MP3
      const buffer = await fs.readFile(cachePath);
      const header = buffer.slice(0, 4).toString();
      if (header.startsWith('ID3') || header.startsWith('fLaC') || buffer[0] === 0xFF) {
        console.log(`[缓存] 使用已缓存的文件`);
        return cachePath;
      } else {
        // Invalid cache, remove it
        await fs.unlink(cachePath);
      }
    } catch {
      // File doesn't exist, continue to download
    }

    // Use outer URL (most reliable)
    const outerUrl = `https://music.163.com/song/media/outer/url?id=${track.id}.mp3`;
    try {
      await this.downloadFile(outerUrl, cachePath);
      return cachePath;
    } catch (error) {
      // If download failed, remove the invalid file
      try {
        await fs.unlink(cachePath);
      } catch {}
      throw new Error(`无法播放 "${track.title}" - 可能需要 VIP 订阅`);
    }
  }

  private async downloadFile(url: string, destPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const headers: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      };
      if (this.musicU) {
        headers['Cookie'] = `MUSIC_U=${this.musicU};`;
      }

      // Build curl command with headers - follow redirects with -L
      const args = ['-L', '-o', destPath, '-s'];
      Object.entries(headers).forEach(([key, value]) => {
        args.push('-H', `${key}: ${value}`);
      });
      args.push(url);

      console.log(`[下载] ${url.substring(0, 60)}...`);
      const download = spawn('curl', args);

      download.on('close', async (code) => {
        if (code === 0) {
          // Verify the downloaded file is actually an MP3
          try {
            const fs = await import('fs');
            const buffer = fs.readFileSync(destPath);
            const header = buffer.slice(0, 4).toString();
            // Check for ID3 (MP3) header or fLaC (FLAC)
            if (header.startsWith('ID3') || header.startsWith('fLaC') || buffer[0] === 0xFF) {
              console.log(`[下载完成] ${destPath.split('/').pop()}`);
              resolve();
            } else {
              fs.unlinkSync(destPath);
              reject(new Error('Downloaded file is not a valid audio file'));
            }
          } catch (e) {
            reject(new Error(`Download verification failed: ${e}`));
          }
        } else {
          reject(new Error(`Download failed with code ${code}`));
        }
      });

      download.on('error', (err) => {
        reject(err);
      });
    });
  }
}
