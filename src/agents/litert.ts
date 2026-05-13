import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { MusicIntent, LiteRTResponse } from '../types/index.js';

export class LiteRTAgent {
  private litertPath: string = 'litert-lm';
  private modelPath: string = '';

  constructor(litertPath?: string) {
    if (litertPath) {
      this.litertPath = litertPath;
    }
  }

  async processIntent(input: string): Promise<MusicIntent> {
    const prompt = `
你是一个音乐意图识别助手。解析用户输入，返回JSON格式的意图。

用户输入: "${input}"

可能的动作类型:
- play: 播放音乐
- pause: 暂停
- next: 下一首
- prev: 上一首
- stop: 停止
- search: 搜索
- add: 添加到队列
- queue: 查看队列
- volume: 调整音量

音乐来源:
- local: 本地文件
- youtube: YouTube搜索

只返回JSON，不要其他内容。格式如下:
{
  "action": "动作类型",
  "query": "搜索关键词（如果适用）",
  "source": "音乐来源（如果适用）",
  "params": {"volume": 音量值（如果是volume动作）}
}`;

    try {
      const response = await this.runLiteRT({
        prompt,
        temperature: 0.3,
        maxTokens: 100
      });

      const jsonMatch = response.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as MusicIntent;
      }

      return this.fallbackIntent(input);
    } catch (error) {
      console.error('LiteRT error:', error);
      return this.fallbackIntent(input);
    }
  }

  async transcribe(audioPath: string): Promise<string> {
    const prompt = `请转录以下音频中的文字内容。音频文件: ${audioPath}`;

    try {
      const response = await this.runLiteRT({
        prompt,
        audio: audioPath,
        temperature: 0.1
      });

      return response.text.trim();
    } catch (error) {
      console.error('Transcription error:', error);
      throw error;
    }
  }

  private async runLiteRT(options: {
    prompt: string;
    audio?: string;
    temperature?: number;
    maxTokens?: number;
  }): Promise<LiteRTResponse> {
    return new Promise((resolve, reject) => {
      const args = ['run'];

      if (options.audio) {
        args.push('--audio', options.audio);
      }

      args.push('--prompt', options.prompt);

      if (options.temperature) {
        args.push('--temperature', options.temperature.toString());
      }

      if (options.maxTokens) {
        args.push('--max-tokens', options.maxTokens.toString());
      }

      const process = spawn(this.litertPath, args);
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
          resolve({ text: output.trim() });
        } else {
          reject(new Error(`LiteRT-LM failed (${code}): ${errorOutput}`));
        }
      });

      process.on('error', (err) => {
        reject(new Error(`Failed to spawn LiteRT-LM: ${err.message}`));
      });
    });
  }

  private fallbackIntent(input: string): MusicIntent {
    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('停') || lowerInput.includes('stop')) {
      return { action: 'stop' };
    }

    if (lowerInput.includes('暂停') || lowerInput.includes('pause')) {
      return { action: 'pause' };
    }

    if (lowerInput.includes('下一') || lowerInput.includes('next')) {
      return { action: 'next' };
    }

    if (lowerInput.includes('上一') || lowerInput.includes('prev')) {
      return { action: 'prev' };
    }

    if (lowerInput.includes('音量') || lowerInput.includes('volume')) {
      const volumeMatch = lowerInput.match(/(\d+)/);
      const volume = volumeMatch ? parseInt(volumeMatch[1]) : 50;
      return { action: 'volume', params: { volume } };
    }

    if (lowerInput.includes('加') || lowerInput.includes('add') || lowerInput.includes('队列')) {
      return { action: 'add', query: input };
    }

    return {
      action: 'play',
      query: input,
      source: this.detectSource(input)
    };
  }

  private detectSource(input: string): 'local' | 'youtube' {
    const lowerInput = input.toLowerCase();

    if (lowerInput.includes('本机') || lowerInput.includes('本地') || lowerInput.includes('local')) {
      return 'local';
    }

    return 'youtube';
  }

  async checkAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const process = spawn(this.litertPath, ['--version']);
      process.on('error', () => resolve(false));
      process.on('close', (code) => resolve(code === 0));
    });
  }
}
