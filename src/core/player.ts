import { spawn, ChildProcess, exec, spawnSync } from 'child_process';
import { Track, PlayerState } from '../types/index.js';
import chalk from 'chalk';

export class MusicPlayer {
  private mpvProcess: ChildProcess | null = null;
  private state: PlayerState;
  private socketPath: string;
  private useWindowsPlayer: boolean = false;
  private mpvChecked: boolean = false;

  private mpvPath: string;

  constructor() {
    this.state = {
      isPlaying: false,
      currentTrack: null,
      queue: [],
      volume: 70,
      position: 0
    };
    this.socketPath = process.platform === 'win32'
      ? '\\\\?\\pipe\\mpv-socket'
      : '/tmp/mpv-socket';

    // Set MPV path based on platform
    if (process.platform === 'win32') {
      this.mpvPath = 'C:\\Program Files\\MPV Player\\mpv.exe';
    } else {
      this.mpvPath = 'mpv';
    }
  }

  private checkMPVAvailable(): boolean {
    if (this.mpvChecked) {
      return !this.useWindowsPlayer;
    }
    this.mpvChecked = true;

    // Synchronous check using spawnSync
    const result = spawnSync(`"${this.mpvPath}"`, ['--version'], { shell: true });
    if (result.error || result.status !== 0) {
      this.useWindowsPlayer = true;
      return false;
    }
    return true;
  }

  async play(track: Track): Promise<void> {
    this.stop();

    const filePath = track.filePath || track.url;
    if (!filePath) {
      throw new Error('Track has no playable source');
    }

    // Try MPV first, fall back to Windows player if MPV fails
    if (process.platform === 'win32') {
      try {
        return await this.playWithMPV(filePath);
      } catch (error) {
        console.log(chalk.yellow('MPV 播放失败，使用 Windows 播放器'));
        return this.playWithWindowsPlayer(filePath);
      }
    }

    return new Promise((resolve, reject) => {
      const args = [
        '--no-video',
        '--no-ytdl',
        `--volume=${this.state.volume}`,
        '--input-ipc-server=' + this.socketPath,
        filePath
      ];

      this.mpvProcess = spawn(this.mpvPath, args, {
        stdio: ['ignore', 'pipe', 'pipe']
      });

      this.mpvProcess.stdout?.on('data', (data) => {
        console.log(data.toString());
      });

      this.mpvProcess.stderr?.on('data', (data) => {
        console.error(data.toString());
      });

      this.mpvProcess.on('error', (err) => {
        reject(new Error(`Failed to start MPV: ${err.message}`));
      });

      this.mpvProcess.on('exit', (code) => {
        this.state.isPlaying = false;
        if (code !== 0 && code !== null) {
          console.log(`MPV exited with code ${code}`);
        }
        this.playNext();
        resolve();
      });

      this.state.isPlaying = true;
      this.state.currentTrack = track;
      console.log(`🎵 Playing: ${track.title}`);
    });
  }

  pause(): void {
    if (this.mpvProcess) {
      this.sendCommand(['set_property', 'pause', true]);
      this.state.isPlaying = false;
    }
  }

  resume(): void {
    if (this.mpvProcess) {
      this.sendCommand(['set_property', 'pause', false]);
      this.state.isPlaying = true;
    }
  }

  stop(): void {
    if (this.mpvProcess) {
      this.mpvProcess.kill();
      this.mpvProcess = null;
    }

    // Also kill any MPV processes on Windows to ensure cleanup
    if (process.platform === 'win32') {
      spawn('taskkill', ['/F', '/IM', 'mpv.exe'], { stdio: 'ignore' });
    }

    this.state.isPlaying = false;
  }

  next(): void {
    this.stop();
    this.playNext();
  }

  previous(): void {
    this.stop();
    if (this.state.queue.length > 1) {
      const prevTrack = this.state.queue[this.state.queue.length - 2];
      this.state.queue = this.state.queue.slice(0, -1);
      this.play(prevTrack);
    }
  }

  setVolume(volume: number): void {
    this.state.volume = Math.max(0, Math.min(100, volume));
    if (this.mpvProcess) {
      this.sendCommand(['set_property', 'volume', this.state.volume]);
    }
  }

  addToQueue(track: Track): void {
    this.state.queue.push(track);
  }

  setQueue(tracks: Track[]): void {
    this.state.queue = tracks;
  }

  clearQueue(): void {
    this.state.queue = [];
  }

  getState(): PlayerState {
    return { ...this.state };
  }

  getQueue(): Track[] {
    return [...this.state.queue];
  }

  private sendCommand(command: any[]): void {
    if (this.mpvProcess?.stdin) {
      this.mpvProcess.stdin.write(JSON.stringify({ command }) + '\n');
    }
  }

  private playNext(): void {
    if (this.state.queue.length > 0) {
      const nextTrack = this.state.queue.shift();
      if (nextTrack) {
        this.play(nextTrack);
      }
    }
  }

  private async playWithMPV(filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const args = [
        '--no-video',
        '--no-ytdl',
        `--volume=${this.state.volume}`,
        filePath
      ];

      const argsStr = args.map(a => `'${a.replace(/'/g, "''")}'`).join(',');

      // -Wait makes PowerShell block until MPV exits, enabling sequential playback
      const psCommand = `Start-Process -FilePath '${this.mpvPath}' -ArgumentList ${argsStr} -WindowStyle Normal -Wait`;

      this.mpvProcess = spawn('powershell.exe', ['-Command', psCommand], {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: false
      });

      this.mpvProcess.on('error', (err) => {
        this.state.isPlaying = false;
        this.mpvProcess = null;
        reject(new Error(`Failed to start MPV: ${err.message}`));
      });

      this.mpvProcess.on('exit', (code, signal) => {
        this.state.isPlaying = false;
        this.mpvProcess = null;
        if (code !== 0 && code !== null) {
          console.log(chalk.yellow(`PowerShell 退出码: ${code}`));
        }
        resolve();
      });

      this.state.isPlaying = true;
      console.log(`🎵 Playing: ${filePath}`);
      console.log('提示: MPV 在独立窗口中运行 (关闭窗口停止播放)');
    });
  }

  private async playWithWindowsPlayer(filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Use Windows Media Player or default audio player
      exec(`powershell -Command "Add-Type -AssemblyName PresentationCore; [Media.WindowsMediaPlayer]$player = New-Object Media.WindowsMediaPlayer; $player.URL = '${filePath.replace(/'/g, "''")}'; $player.controls.play()"`, (error) => {
        if (error) {
          // Fallback to start command
          exec(`cmd /c start "" "${filePath}"`, (err) => {
            if (err) {
              reject(new Error(`Failed to play: ${err.message}`));
            } else {
              this.state.isPlaying = true;
              console.log(`Playing: ${filePath}`);
              resolve();
            }
          });
        } else {
          this.state.isPlaying = true;
          console.log(`Playing: ${filePath}`);
          resolve();
        }
      });
    });
  }
}
