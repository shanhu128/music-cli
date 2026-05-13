import { spawn } from 'child_process';
import { Track, MusicSource } from '../types/index.js';

export class YouTubeSource implements MusicSource {
  private ytdlPath: string;
  private pythonPath: string;

  constructor(ytdlPath?: string) {
    if (ytdlPath) {
      this.ytdlPath = ytdlPath;
      this.pythonPath = 'python';
    } else if (process.platform === 'win32') {
      this.pythonPath = 'C:\\Users\\redmi\\AppData\\Local\\Python\\bin\\python.exe';
      this.ytdlPath = 'yt_dlp';
    } else {
      this.pythonPath = 'python3';
      this.ytdlPath = 'yt_dlp';
    }
  }

  async search(query: string): Promise<Track[]> {
    return new Promise((resolve, reject) => {
      const results: Track[] = [];
      const args = [
        '-m', this.ytdlPath,
        `ytsearch:${query}`,
        '--flat-playlist',
        '--print', '%(id)s|%(title)s|%(duration)s|%(uploader)s',
        '--no-warnings'
      ];

      const cmd = this.pythonPath || 'python';
      const process = spawn(cmd, args);
      let output = '';
      let errorOutput = '';

      process.stdout?.on('data', (data) => {
        output += data.toString();
      });

      process.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          const lines = output.trim().split('\n');
          for (const line of lines) {
            const parts = line.split('|');
            if (parts.length >= 2) {
              results.push({
                id: parts[0],
                title: parts[1],
                duration: parts[2] ? this.parseDuration(parts[2]) : undefined,
                artist: parts[3],
                source: 'youtube',
                url: `https://www.youtube.com/watch?v=${parts[0]}`
              });
            }
          }
          resolve(results);
        } else {
          reject(new Error(`yt-dlp failed: ${errorOutput}`));
        }
      });

      process.on('error', (err) => {
        reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
      });
    });
  }

  async getStreamUrl(track: Track): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = [
        '-m', this.ytdlPath,
        '--format', 'bestaudio',
        '--get-url',
        '--no-warnings'
      ];

      if (track.url) {
        args.push(track.url);
      } else if (track.id) {
        args.push(`https://www.youtube.com/watch?v=${track.id}`);
      } else {
        reject(new Error('Track has no URL or ID'));
        return;
      }

      const cmd = this.pythonPath || 'python';
      const process = spawn(cmd, args);
      let output = '';
      let errorOutput = '';

      process.stdout?.on('data', (data) => {
        output += data.toString();
      });

      process.stderr?.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          resolve(output.trim());
        } else {
          reject(new Error(`yt-dlp failed: ${errorOutput}`));
        }
      });

      process.on('error', (err) => {
        reject(new Error(`Failed to spawn yt-dlp: ${err.message}`));
      });
    });
  }

  private parseDuration(duration: string): number {
    const parts = duration.split(':').map(Number);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
    return parts[0] || 0;
  }
}
