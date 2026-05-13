#!/usr/bin/env node

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { MusicPlayer } from '../core/player.js';
import { PlayQueue } from '../core/queue.js';
import { IntentParser } from '../core/intent.js';
import { LocalMusicSource } from '../sources/local.js';
import { YouTubeSource } from '../sources/youtube.js';
import { NetEaseSource } from '../sources/netease.js';
import { LiteRTAgent } from '../agents/litert.js';
import { MusicGooseAgent } from '../agents/goose.agent.js';
import { Track } from '../types/index.js';

const program = new Command();

let player: MusicPlayer;
let queue: PlayQueue;
let intentParser: IntentParser;
let localSource: LocalMusicSource;
let youtubeSource: YouTubeSource;
let neteaseSource: NetEaseSource;
let litertAgent: LiteRTAgent;
let gooseAgent: MusicGooseAgent;

player = new MusicPlayer();
queue = new PlayQueue();
intentParser = new IntentParser();
localSource = new LocalMusicSource();
youtubeSource = new YouTubeSource();
neteaseSource = new NetEaseSource();
litertAgent = new LiteRTAgent();
gooseAgent = new MusicGooseAgent();

function getSourceForTrack(track: Track): any {
  if (track.source === 'local') return localSource;
  if (track.source === 'youtube') return youtubeSource;
  if (track.source === 'netease') return neteaseSource;
  return neteaseSource; // default
}

program
  .name('music')
  .description('交互式音乐CLI工具 - 集成LiteRT-LM和Goose Agent')
  .version('1.0.0');

program
  .command('play [query]')
  .description('播放音乐（支持搜索或本地文件）')
  .option('-s, --source <source>', '音乐来源 (local|youtube|netease)', 'netease')
  .option('-l, --local', '强制使用本地音乐库')
  .action(async (query, options) => {
    if (!query) {
      const answers = await inquirer.prompt([
        { type: 'input', name: 'query', message: '🎵 想听什么？' }
      ]);
      query = answers.query;
    }

    const spinner = ora('正在搜索...').start();

    try {
      let source;
      if (options.local || options.source === 'local') {
        source = localSource;
      } else if (options.source === 'netease') {
        source = neteaseSource;
      } else {
        source = youtubeSource;
      }
      const tracks = await source.search(query);

      spinner.stop();

      if (tracks.length === 0) {
        console.log(chalk.yellow('未找到相关音乐'));
        return;
      }

      const selected = await selectTrack(tracks);
      await playTrack(selected, source);
      await queue.add(selected);
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('播放失败:'), error);
    }
  });

program
  .command('pause')
  .description('暂停播放')
  .action(() => {
    player.pause();
    console.log(chalk.gray('⏸ 已暂停'));
  });

program
  .command('resume')
  .description('恢复播放')
  .action(() => {
    player.resume();
    console.log(chalk.green('▶ 继续播放'));
  });

program
  .command('stop')
  .description('停止播放')
  .action(async () => {
    player.stop();
    await queue.clear();
    console.log(chalk.gray('⏹ 已停止'));
  });

program
  .command('next')
  .description('下一首')
  .action(async () => {
    const next = await queue.next();
    if (next) {
      await playTrack(next, getSourceForTrack(next));
    } else {
      console.log(chalk.yellow('队列中没有更多歌曲'));
    }
  });

program
  .command('prev')
  .description('上一首')
  .action(async () => {
    const prev = await queue.previous();
    if (prev) {
      await playTrack(prev, getSourceForTrack(prev));
    } else {
      console.log(chalk.yellow('已经是第一首了'));
    }
  });

program
  .command('add <query>')
  .description('添加歌曲到队列')
  .option('-s, --source <source>', '音乐来源 (local|youtube|netease)', 'netease')
  .action(async (query, options) => {
    const spinner = ora('正在搜索...').start();

    try {
      let source;
      if (options.source === 'local') {
        source = localSource;
      } else if (options.source === 'netease') {
        source = neteaseSource;
      } else {
        source = youtubeSource;
      }
      const tracks = await source.search(query);

      spinner.stop();

      if (tracks.length === 0) {
        console.log(chalk.yellow('未找到相关音乐'));
        return;
      }

      const selected = await selectTrack(tracks);
      await queue.add(selected);
      console.log(chalk.green(`✓ 已添加: ${selected.title}`));
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('添加失败:'), error);
    }
  });

program
  .command('queue')
  .description('查看播放队列')
  .action(async () => {
    const tracks = await queue.getQueue();
    const current = await queue.getIndex();

    if (tracks.length === 0) {
      console.log(chalk.gray('队列为空'));
      return;
    }

    console.log(chalk.bold('\n播放队列:\n'));
    tracks.forEach((track, index) => {
      const prefix = index === current ? chalk.green('▶ ') : '  ';
      const title = track.title || 'Unknown';
      const artist = track.artist ? chalk.gray(` - ${track.artist}`) : '';
      console.log(`${prefix}${index + 1}. ${title}${artist}`);
    });
    console.log('');
  });

program
  .command('remove <number>')
  .description('从队列中删除指定歌曲')
  .action(async (number) => {
    const tracks = await queue.getQueue();
    const index = parseInt(number) - 1;

    if (index < 0 || index >= tracks.length) {
      console.log(chalk.red('无效的序号'));
      return;
    }

    const track = tracks[index];
    await queue.remove(index);
    console.log(chalk.green(`✓ 已删除: ${track.title}`));

    // 显示更新后的队列
    const remaining = await queue.getQueue();
    if (remaining.length > 0) {
      console.log(chalk.gray(`\n队列中还剩 ${remaining.length} 首歌曲\n`));
    } else {
      console.log(chalk.gray('\n队列已清空\n'));
    }
  });

program
  .command('clear')
  .description('清空播放队列')
  .action(async () => {
    await queue.clear();
    console.log(chalk.green('✓ 队列已清空'));
  });

program
  .command('play-queue')
  .description('播放队列中的所有歌曲')
  .action(async () => {
    const tracks = await queue.getQueue();

    if (tracks.length === 0) {
      console.log(chalk.yellow('队列为空，请先添加歌曲'));
      return;
    }

    console.log(chalk.green(`开始播放 ${tracks.length} 首歌曲...`));
    console.log(chalk.gray('提示: 每首歌结束后会自动播放下一首 (Ctrl+C 停止)\n'));

    // Start from the first track
    let currentTrack = await queue.getCurrent();
    if (!currentTrack && tracks.length > 0) {
      await queue.setIndex(0);
      currentTrack = tracks[0];
    }

    while (currentTrack) {
      const source = getSourceForTrack(currentTrack);
      const currentIndex = await queue.getIndex();

      try {
        console.log(chalk.blue(`[${currentIndex + 1}/${tracks.length}] 播放: ${currentTrack.title}`));
        await playTrack(currentTrack, source);
      } catch (error) {
        console.error(chalk.red(`播放失败: ${currentTrack.title}`), error);
      }

      // Move to next track
      currentTrack = await queue.next();
    }

    console.log(chalk.gray('\n队列播放完成'));
  });

program
  .command('play-queue-loop')
  .description('循环播放队列')
  .action(async () => {
    const tracks = await queue.getQueue();

    if (tracks.length === 0) {
      console.log(chalk.yellow('队列为空，请先添加歌曲'));
      return;
    }

    // Enable repeat all mode
    queue.setRepeat('all');

    console.log(chalk.green(`循环播放 ${tracks.length} 首歌曲 (Ctrl+C 退出)...`));
    console.log(chalk.gray('提示: 每首歌结束后会自动播放下一首\n'));

    // Start from the first track
    let currentTrack = await queue.getCurrent();
    if (!currentTrack && tracks.length > 0) {
      await queue.setIndex(0);
      currentTrack = tracks[0];
    }

    let loopCount = 0;
    while (true) {
      while (currentTrack) {
        const source = getSourceForTrack(currentTrack);
        const currentIndex = await queue.getIndex();

        try {
          console.log(chalk.blue(`[循环 ${loopCount + 1} - ${currentIndex + 1}/${tracks.length}] 播放: ${currentTrack.title}`));
          await playTrack(currentTrack, source);
        } catch (error) {
          console.error(chalk.red(`播放失败: ${currentTrack.title}`), error);
        }

        // Move to next track
        currentTrack = await queue.next();
      }

      loopCount++;
      console.log(chalk.gray(`\n--- 第 ${loopCount} 轮循环完成 ---\n`));

      // Reset to start of queue for next loop
      await queue.setIndex(0);
      currentTrack = await queue.getCurrent();
    }
  });

program
  .command('status')
  .description('查看播放状态')
  .action(async () => {
    const state = player.getState();
    const tracks = await queue.getQueue();
    const current = await queue.getIndex();

    console.log(chalk.bold('\n播放状态:\n'));

    if (state.currentTrack) {
      console.log(`${chalk.green('▶ 当前播放:')} ${state.currentTrack.title}`);
      if (state.currentTrack.artist) {
        console.log(`${chalk.gray('   歌手:')} ${state.currentTrack.artist}`);
      }
    } else {
      console.log(chalk.gray('⏸ 未播放'));
    }

    console.log(`${chalk.gray('状态:')} ${state.isPlaying ? chalk.green('播放中') : chalk.yellow('已暂停')}`);
    console.log(`${chalk.gray('音量:')} ${state.volume}%`);

    if (tracks.length > 0) {
      console.log(`${chalk.gray('队列:')} ${current + 1}/${tracks.length}`);
    }

    console.log('');
  });

program
  .command('volume [level]')
  .description('设置音量 (0-100)')
  .action((level) => {
    if (level !== undefined) {
      const vol = Math.max(0, Math.min(100, parseInt(level)));
      player.setVolume(vol);
      console.log(chalk.green(`🔊 音量: ${vol}%`));
    } else {
      const state = player.getState();
      console.log(chalk.gray(`🔊 当前音量: ${state.volume}%`));
    }
  });

program
  .command('voice')
  .description('语音输入模式')
  .action(async () => {
    console.log(chalk.blue('🎤 语音输入模式'));

    const hasLiteRT = await litertAgent.checkAvailable();

    if (!hasLiteRT) {
      console.log(chalk.yellow('LiteRT-LM 未安装，使用简单模式'));
      console.log(chalk.gray('安装: uv tool install litert-lm'));
    }

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'command',
        message: '请输入命令（或语音文字）:'
      }
    ]);

    await processCommand(answers.command);
  });

program
  .command('ai <command>')
  .description('使用AI解析并执行命令')
  .action(async (command) => {
    await processCommand(command);
  });

program
  .command('scan [dir]')
  .description('扫描本地音乐目录')
  .action(async (dir) => {
    const scanDir = dir || './music';
    const spinner = ora(`扫描目录: ${scanDir}`).start();

    try {
      localSource.setMusicDir(scanDir);
      const tracks = await localSource.getAllTracks();

      spinner.stop();
      console.log(chalk.green(`找到 ${tracks.length} 首歌曲`));

      if (tracks.length > 0) {
        console.log(chalk.bold('\n最近添加的:\n'));
        tracks.slice(-10).forEach((track, index) => {
          console.log(`  ${track.title}`);
        });
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('扫描失败:'), error);
    }
  });

async function selectTrack(tracks: Track[]): Promise<Track> {
  if (tracks.length === 1) {
    return tracks[0];
  }

  const { selected } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selected',
      message: '选择一首歌曲:',
      choices: tracks.slice(0, 10).map((track, index) => ({
        name: `${track.title}${track.artist ? ` - ${track.artist}` : ''}`,
        value: index
      }))
    }
  ]);

  return tracks[selected];
}

async function playTrack(track: Track, source: any): Promise<void> {
  const spinner = ora('准备播放...').start();

  try {
    // Always get fresh URL for streaming sources (URLs may expire)
    // For netease, getStreamUrl handles cache internally
    if (track.source === 'youtube' || track.source === 'netease') {
      track.filePath = await source.getStreamUrl(track);
    }

    spinner.stop();
    await player.play(track);

    // Don't add to queue here - queue is managed separately
  } catch (error) {
    spinner.stop();
    throw error;
  }
}

async function processCommand(command: string): Promise<void> {
  const spinner = ora('AI处理中...').start();

  try {
    const hasLiteRT = await litertAgent.checkAvailable();
    let intent;

    if (hasLiteRT) {
      intent = await litertAgent.processIntent(command);
    } else {
      intent = intentParser.parse(command);
    }

    spinner.stop();

    await executeIntent(intent);
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('命令处理失败:'), error);
  }
}

async function executeIntent(intent: any): Promise<void> {
  switch (intent.action) {
    case 'play':
      if (intent.query) {
        let source;
        if (intent.source === 'local') {
          source = localSource;
        } else if (intent.source === 'youtube') {
          source = youtubeSource;
        } else {
          source = neteaseSource; // default
        }
        const spinner = ora('搜索中...').start();
        const tracks = await source.search(intent.query);
        spinner.stop();

        if (tracks.length > 0) {
          await playTrack(tracks[0], source);
        } else {
          console.log(chalk.yellow('未找到相关音乐'));
        }
      } else {
        player.resume();
      }
      break;

    case 'pause':
      player.pause();
      console.log(chalk.gray('⏸ 已暂停'));
      break;

    case 'stop':
      player.stop();
      console.log(chalk.gray('⏹ 已停止'));
      break;

    case 'next':
      const next = await queue.next();
      if (next) {
        await playTrack(next, getSourceForTrack(next));
      }
      break;

    case 'prev':
      const prev = await queue.previous();
      if (prev) {
        await playTrack(prev, getSourceForTrack(prev));
      }
      break;

    case 'volume':
      const vol = intent.params?.volume || 50;
      player.setVolume(vol);
      console.log(chalk.green(`🔊 音量: ${vol}%`));
      break;

    case 'queue':
      const tracks = await queue.getQueue();
      const current = await queue.getIndex();

      if (tracks.length === 0) {
        console.log(chalk.gray('队列为空'));
        return;
      }

      console.log(chalk.bold('\n播放队列:\n'));
      tracks.forEach((track, index) => {
        const prefix = index === current ? chalk.green('▶ ') : '  ';
        const title = track.title || 'Unknown';
        const artist = track.artist ? chalk.gray(` - ${track.artist}`) : '';
        console.log(`${prefix}${index + 1}. ${title}${artist}`);
      });
      console.log('');
      break;

    case 'add':
      if (intent.query) {
        let source;
        if (intent.source === 'local') {
          source = localSource;
        } else if (intent.source === 'youtube') {
          source = youtubeSource;
        } else {
          source = neteaseSource;
        }
        const spinner = ora('搜索中...').start();
        const tracks = await source.search(intent.query);
        spinner.stop();

        if (tracks.length > 0) {
          await queue.add(tracks[0]);
          console.log(chalk.green(`✓ 已添加: ${tracks[0].title}`));
        }
      }
      break;

    default:
      console.log(chalk.yellow(`未知动作: ${intent.action}`));
  }
}

program.parse();
