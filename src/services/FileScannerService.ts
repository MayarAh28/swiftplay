import RNFS from 'react-native-fs';
import {Platform} from 'react-native';
import {VideoFile} from '../types';
import {isVideoFile, pathToId, displayName} from '../utils/helpers';

const VIDEO_ROOTS =
  Platform.OS === 'android'
    ? [
        RNFS.ExternalStorageDirectoryPath,
        `${RNFS.ExternalStorageDirectoryPath}/Download`,
        `${RNFS.ExternalStorageDirectoryPath}/Movies`,
        `${RNFS.ExternalStorageDirectoryPath}/DCIM`,
      ]
    : [RNFS.DocumentDirectoryPath, RNFS.LibraryDirectoryPath];

async function scanDir(
  dir: string,
  depth: number = 0,
): Promise<VideoFile[]> {
  if (depth > 4) return [];
  let items: RNFS.ReadDirItem[] = [];
  try {
    items = await RNFS.readDir(dir);
  } catch {
    return [];
  }

  const results: VideoFile[] = [];

  for (const item of items) {
    if (item.isDirectory() && depth < 4) {
      const nested = await scanDir(item.path, depth + 1);
      results.push(...nested);
    } else if (item.isFile() && isVideoFile(item.name)) {
      const path = item.path;
      const base = path.replace(/\.[^/.]+$/, '');
      const subtitleExts = ['.srt', '.ass', '.vtt'];
      let subtitlePath: string | undefined;
      for (const ext of subtitleExts) {
        const candidate = base + ext;
        if (await RNFS.exists(candidate)) {
          subtitlePath = candidate;
          break;
        }
      }
      results.push({
        id: pathToId(path),
        path,
        name: item.name,
        displayName: displayName(path),
        size: Number(item.size),
        duration: 0,
        modifiedAt: item.mtime ? item.mtime.getTime() : Date.now(),
        hasSubtitle: !!subtitlePath,
        subtitlePath,
      });
    }
  }
  return results;
}

export const FileScannerService = {
  async scanAll(): Promise<VideoFile[]> {
    const allFiles: VideoFile[] = [];
    for (const root of VIDEO_ROOTS) {
      const exists = await RNFS.exists(root);
      if (exists) {
        const files = await scanDir(root);
        allFiles.push(...files);
      }
    }
    // Deduplicate by id
    const seen = new Set<string>();
    return allFiles.filter(f => {
      if (seen.has(f.id)) return false;
      seen.add(f.id);
      return true;
    });
  },

  async scanDirectory(dirPath: string): Promise<VideoFile[]> {
    return scanDir(dirPath, 0);
  },

  async readSubtitle(path: string): Promise<string> {
    return RNFS.readFile(path, 'utf8');
  },
};
