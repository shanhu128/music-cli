import { spawn } from 'child_process';
import { MusicIntent } from '../types/index.js';

interface WorkflowOptions {
  tools?: string[];
  context?: Record<string, any>;
}

export class MusicGooseAgent {
  private goosePath: string = 'goose';

  constructor(goosePath?: string) {
    if (goosePath) {
      this.goosePath = goosePath;
    }
  }

  async executeWorkflow(userCommand: string, options: WorkflowOptions = {}): Promise<any> {
    const workflowPrompt = this.buildWorkflowPrompt(userCommand, options);

    return new Promise((resolve, reject) => {
      const args = ['run', workflowPrompt];

      if (options.tools && options.tools.length > 0) {
        args.push('--tools', options.tools.join(','));
      }

      const process = spawn(this.goosePath, args);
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
          try {
            const result = JSON.parse(output);
            resolve(result);
          } catch {
            resolve({ output: output.trim() });
          }
        } else {
          reject(new Error(`Goose failed (${code}): ${errorOutput}`));
        }
      });

      process.on('error', (err) => {
        reject(new Error(`Failed to spawn Goose: ${err.message}`));
      });
    });
  }

  async executeIntent(intent: MusicIntent, context: Record<string, any> = {}): Promise<any> {
    const workflowSteps = this.getWorkflowSteps(intent);

    const workflow = `
执行音乐控制任务:

意图: ${intent.action}
${intent.query ? `查询: ${intent.query}` : ''}
${intent.source ? `来源: ${intent.source}` : ''}
${intent.params ? `参数: ${JSON.stringify(intent.params)}` : ''}

工作流步骤:
${workflowSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}

上下文: ${JSON.stringify(context)}

请执行这些步骤并返回结果。
`;

    return this.executeWorkflow(workflow, { context });
  }

  private buildWorkflowPrompt(command: string, options: WorkflowOptions): string {
    return `
音乐控制任务: ${command}

可用工具:
${options.tools?.map(t => `- ${t}`).join('\n') || '- play_music\n- search_music\n- control_player'}

${options.context ? `上下文: ${JSON.stringify(options.context)}` : ''}

请执行任务并返回结果。
`;
  }

  private getWorkflowSteps(intent: MusicIntent): string[] {
    switch (intent.action) {
      case 'play':
        return [
          '解析用户请求',
          intent.source === 'local' ? '搜索本地音乐库' : '搜索YouTube',
          '获取播放URL',
          '开始播放'
        ];
      case 'pause':
        return ['暂停当前播放'];
      case 'next':
        return ['播放队列中的下一首'];
      case 'prev':
        return ['播放队列中的上一首'];
      case 'stop':
        return ['停止播放并清空队列'];
      case 'add':
        return [
          '解析用户请求',
          intent.source === 'local' ? '搜索本地音乐库' : '搜索YouTube',
          '添加到播放队列'
        ];
      case 'volume':
        return [`设置音量为 ${intent.params?.volume || 50}`];
      case 'queue':
        return ['获取当前播放队列'];
      default:
        return ['处理请求'];
    }
  }

  async checkAvailable(): Promise<boolean> {
    return new Promise((resolve) => {
      const process = spawn(this.goosePath, ['--version']);
      process.on('error', () => resolve(false));
      process.on('close', (code) => resolve(code === 0));
    });
  }
}
