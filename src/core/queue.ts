import { Track } from '../types/index.js';
import { promises as fs } from 'fs';
import path from 'path';
import { homedir } from 'os';

const QUEUE_FILE = path.join(homedir(), '.music-cli', 'queue.json');

export class PlayQueue {
  private queue: Track[] = [];
  private currentIndex: number = -1;
  private history: Track[] = [];
  private isShuffle: boolean = false;
  private repeatMode: 'none' | 'one' | 'all' = 'none';
  private initialized: boolean = false;

  constructor() {
    // Don't call async load in constructor
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.load();
      this.initialized = true;
    }
  }

  private async load(): Promise<void> {
    try {
      const data = await fs.readFile(QUEUE_FILE, 'utf-8');
      const saved = JSON.parse(data);
      this.queue = saved.queue || [];
      this.currentIndex = saved.currentIndex || -1;
    } catch {
      // File doesn't exist or is invalid, start fresh
      this.queue = [];
      this.currentIndex = -1;
    }
  }

  private async save(): Promise<void> {
    try {
      const dir = path.dirname(QUEUE_FILE);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(QUEUE_FILE, JSON.stringify({
        queue: this.queue,
        currentIndex: this.currentIndex
      }));
    } catch (error) {
      // Silently fail if we can't save
    }
  }

  async add(track: Track): Promise<void> {
    await this.ensureInitialized();
    this.queue.push(track);
    await this.save();
  }

  async addMultiple(tracks: Track[]): Promise<void> {
    await this.ensureInitialized();
    this.queue.push(...tracks);
    await this.save();
  }

  async insert(track: Track, position: number): Promise<void> {
    await this.ensureInitialized();
    this.queue.splice(position, 0, track);
    await this.save();
  }

  async remove(index: number): Promise<void> {
    await this.ensureInitialized();
    if (index >= 0 && index < this.queue.length) {
      this.queue.splice(index, 1);
      if (this.currentIndex >= index && this.currentIndex > 0) {
        this.currentIndex--;
      }
      await this.save();
    }
  }

  async clear(): Promise<void> {
    await this.ensureInitialized();
    this.queue = [];
    this.currentIndex = -1;
    await this.save();
  }

  async next(): Promise<Track | null> {
    await this.ensureInitialized();
    if (this.repeatMode === 'one' && this.currentIndex >= 0) {
      return this.queue[this.currentIndex];
    }

    this.currentIndex++;

    if (this.currentIndex >= this.queue.length) {
      if (this.repeatMode === 'all') {
        this.currentIndex = 0;
        return this.queue[0];
      }
      return null;
    }

    await this.save();
    return this.queue[this.currentIndex];
  }

  async previous(): Promise<Track | null> {
    await this.ensureInitialized();
    this.currentIndex--;

    if (this.currentIndex < 0) {
      this.currentIndex = 0;
      return null;
    }

    await this.save();
    return this.queue[this.currentIndex];
  }

  async getCurrent(): Promise<Track | null> {
    await this.ensureInitialized();
    if (this.currentIndex >= 0 && this.currentIndex < this.queue.length) {
      return this.queue[this.currentIndex];
    }
    return null;
  }

  async getQueue(): Promise<Track[]> {
    await this.ensureInitialized();
    return [...this.queue];
  }

  async getIndex(): Promise<number> {
    await this.ensureInitialized();
    return this.currentIndex;
  }

  async setIndex(index: number): Promise<void> {
    await this.ensureInitialized();
    this.currentIndex = Math.max(-1, Math.min(index, this.queue.length - 1));
  }

  async isEmpty(): Promise<boolean> {
    await this.ensureInitialized();
    return this.queue.length === 0;
  }

  async size(): Promise<number> {
    await this.ensureInitialized();
    return this.queue.length;
  }

  shuffle(): void {
    // Shuffle can work synchronously after initialization
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.isShuffle = true;
    this.save();
  }

  unshuffle(): void {
    this.isShuffle = false;
  }

  setRepeat(mode: 'none' | 'one' | 'all'): void {
    this.repeatMode = mode;
  }

  getRepeat(): 'none' | 'one' | 'all' {
    return this.repeatMode;
  }
}
