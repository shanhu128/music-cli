import { MusicIntent } from '../types/index.js';

export class IntentParser {
  parse(input: string): MusicIntent {
    const lowerInput = input.toLowerCase().trim();

    if (this.isStopCommand(lowerInput)) {
      return { action: 'stop' };
    }

    if (this.isPauseCommand(lowerInput)) {
      return { action: 'pause' };
    }

    if (this.isResumeCommand(lowerInput)) {
      return { action: 'play' };
    }

    if (this.isNextCommand(lowerInput)) {
      return { action: 'next' };
    }

    if (this.isPrevCommand(lowerInput)) {
      return { action: 'prev' };
    }

    if (this.isVolumeCommand(lowerInput)) {
      return this.parseVolumeCommand(lowerInput);
    }

    if (this.isQueueCommand(lowerInput)) {
      return { action: 'queue' };
    }

    if (this.isAddCommand(lowerInput)) {
      return this.parseAddCommand(lowerInput);
    }

    return this.parsePlayCommand(lowerInput);
  }

  private isStopCommand(input: string): boolean {
    return ['停', '停止', 'stop'].some(cmd => input === cmd || input.startsWith(cmd));
  }

  private isPauseCommand(input: string): boolean {
    return ['暂停', 'pause', '歇会儿'].some(cmd => input === cmd || input.startsWith(cmd));
  }

  private isResumeCommand(input: string): boolean {
    return ['继续', 'resume', '恢复播放'].some(cmd => input === cmd || input.startsWith(cmd));
  }

  private isNextCommand(input: string): boolean {
    return ['下一首', '下一个', 'next', '切歌', '换歌'].some(cmd => input.includes(cmd));
  }

  private isPrevCommand(input: string): boolean {
    return ['上一首', '上一个', 'prev', 'previous', 'previous'].some(cmd => input.includes(cmd));
  }

  private isVolumeCommand(input: string): boolean {
    return input.includes('音量') || input.includes('volume') || input.includes('声音') || input.includes('大声点') || input.includes('小声点');
  }

  private isQueueCommand(input: string): boolean {
    return ['队列', '列表', 'queue', 'playlist', '播放列表'].some(cmd => input.includes(cmd));
  }

  private isAddCommand(input: string): boolean {
    return ['加', '添加', 'add', 'add to queue'].some(cmd => input.startsWith(cmd));
  }

  private parseVolumeCommand(input: string): MusicIntent {
    const volumeMatch = input.match(/(\d+)/);
    let volume = 50;

    if (input.includes('最大') || input.includes('max')) {
      volume = 100;
    } else if (input.includes('最小') || input.includes('min')) {
      volume = 0;
    } else if (input.includes('大声点') || input.includes('大一点') || input.includes('大声')) {
      volume = 80;
    } else if (input.includes('小声点') || input.includes('小一点') || input.includes('小声')) {
      volume = 30;
    } else if (volumeMatch) {
      volume = parseInt(volumeMatch[1]);
    }

    return { action: 'volume', params: { volume } };
  }

  private parseAddCommand(input: string): MusicIntent {
    const query = input.replace(/^(加|添加|add|add to queue)\s*/i, '').trim();
    return {
      action: 'add',
      query: query || undefined,
      source: this.detectSource(input)
    };
  }

  private parsePlayCommand(input: string): MusicIntent {
    const query = this.extractQuery(input);

    if (!query) {
      return { action: 'play' };
    }

    return {
      action: 'play',
      query,
      source: this.detectSource(input)
    };
  }

  private extractQuery(input: string): string | undefined {
    const prefixes = ['播放', '放', 'play', '来一首', '来点', '听', '我想听'];
    let query = input;

    for (const prefix of prefixes) {
      if (input.startsWith(prefix)) {
        query = input.slice(prefix.length).trim();
        break;
      }
    }

    return query || undefined;
  }

  private detectSource(input: string): 'local' | 'youtube' {
    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('本机') || lowerInput.includes('本地') || lowerInput.includes('local')) {
      return 'local';
    }

    return 'youtube';
  }
}
