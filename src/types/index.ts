export interface Track {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  url?: string;
  filePath?: string;
  source: 'local' | 'youtube' | 'jamendo' | 'netease';
}

export interface MusicIntent {
  action: 'play' | 'pause' | 'next' | 'prev' | 'stop' | 'search' | 'add' | 'queue' | 'volume';
  query?: string;
  source?: 'local' | 'youtube' | 'jamendo';
  params?: Record<string, any>;
}

export interface PlayerState {
  isPlaying: boolean;
  currentTrack: Track | null;
  queue: Track[];
  volume: number;
  position: number;
}

export interface MusicSource {
  search(query: string): Promise<Track[]>;
  getStreamUrl(track: Track): Promise<string>;
}

export interface LiteRTResponse {
  text: string;
  intent?: MusicIntent;
}
