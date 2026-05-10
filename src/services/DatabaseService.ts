import SQLite, {SQLiteDatabase} from 'react-native-sqlite-storage';
import {DailyStat, PlaybackSession, VideoStat} from '../types';
import dayjs from 'dayjs';

SQLite.enablePromise(true);

let db: SQLiteDatabase | null = null;

export const DatabaseService = {
  async init(): Promise<void> {
    db = await SQLite.openDatabase({name: 'swiftplay.db', location: 'default'});
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS sessions (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        video_id       TEXT NOT NULL,
        video_name     TEXT NOT NULL,
        started_at     INTEGER NOT NULL,
        watched_sec    REAL NOT NULL,
        saved_sec      REAL NOT NULL,
        auto_speed_on  INTEGER NOT NULL,
        date           TEXT NOT NULL
      );
    `);
    await db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_sessions_date ON sessions(date);
    `);
    await db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_sessions_video ON sessions(video_id);
    `);
  },

  async saveSession(
    session: PlaybackSession,
    videoName: string,
  ): Promise<void> {
    if (!db) return;
    const date = dayjs(session.startedAt).format('YYYY-MM-DD');
    await db.executeSql(
      `INSERT INTO sessions
        (video_id, video_name, started_at, watched_sec, saved_sec, auto_speed_on, date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        session.videoId,
        videoName,
        session.startedAt,
        session.watchedDuration,
        session.savedDuration,
        session.autoSpeedEnabled ? 1 : 0,
        date,
      ],
    );
  },

  async getTotalSaved(): Promise<number> {
    if (!db) return 0;
    const [result] = await db.executeSql(
      'SELECT SUM(saved_sec) as total FROM sessions',
    );
    return result.rows.item(0)?.total ?? 0;
  },

  async getDailyStats(days: number = 30): Promise<DailyStat[]> {
    if (!db) return [];
    const since = dayjs().subtract(days, 'day').format('YYYY-MM-DD');
    const [result] = await db.executeSql(
      `SELECT date, SUM(saved_sec) as savedSeconds, COUNT(*) as videosWatched
       FROM sessions
       WHERE date >= ?
       GROUP BY date
       ORDER BY date ASC`,
      [since],
    );
    const rows: DailyStat[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      rows.push(result.rows.item(i));
    }
    return rows;
  },

  async getVideoStats(limit: number = 20): Promise<VideoStat[]> {
    if (!db) return [];
    const [result] = await db.executeSql(
      `SELECT
         video_id as videoId,
         video_name as videoName,
         SUM(saved_sec) as totalSavedSeconds,
         MAX(started_at) as lastWatched,
         AVG(CAST(auto_speed_on AS REAL)) as autoSpeedRatio
       FROM sessions
       GROUP BY video_id
       ORDER BY lastWatched DESC
       LIMIT ?`,
      [limit],
    );
    const rows: VideoStat[] = [];
    for (let i = 0; i < result.rows.length; i++) {
      rows.push(result.rows.item(i));
    }
    return rows;
  },
};
