import { promises as fs } from 'fs';
import path from 'path';
import { Track, MusicSource } from '../types/index.js';

const SUPPORTED_FORMATS = ['.mp3', '.flac', '.wav', '.m4a', '.ogg', '.wma', '.aac'];

export class LocalMusicSource implements MusicSource {
  private musicDir: string;

  constructor(musicDir: string = './music') {
    this.musicDir = musicDir;
  }

  async search(query: string): Promise<Track[]> {
    const results: Track[] = [];
    const files = await this.scanDirectory(this.musicDir);
    const lowerQuery = query.toLowerCase();

    for (const file of files) {
      const fileName = path.basename(file, path.extname(file)).toLowerCase();
      if (fileName.includes(lowerQuery)) {
        results.push(this.createTrack(file));
      }
    }

    return results;
  }

  async getStreamUrl(track: Track): Promise<string> {
    if (!track.filePath) {
      throw new Error('Local track has no file path');
    }
    return track.filePath;
  }

  async scanDirectory(dir: string): Promise<string[]> {
    const files: string[] = [];

    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
          files.push(...await this.scanDirectory(fullPath));
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (SUPPORTED_FORMATS.includes(ext)) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      console.error(`Error scanning directory ${dir}:`, error);
    }

    return files;
  }

  async getAllTracks(): Promise<Track[]> {
    const files = await this.scanDirectory(this.musicDir);
    return files.map(file => this.createTrack(file));
  }

  private createTrack(filePath: string): Track {
    const fileName = path.basename(filePath, path.extname(filePath));
    const parts = fileName.split('-').map(p => p.trim());

    if (parts.length >= 2) {
      return {
        id: Buffer.from(filePath).toString('base64'),
        title: parts.slice(1).join('-'),
        artist: parts[0],
        filePath: filePath,
        source: 'local' as const
      };
    }

    return {
      id: Buffer.from(filePath).toString('base64'),
      title: fileName,
      filePath: filePath,
      source: 'local' as const
    };
  }

  setMusicDir(dir: string): void {
    this.musicDir = dir;
  }
}
