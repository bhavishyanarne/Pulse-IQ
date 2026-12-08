import type { Request, Response } from 'express';
import JSZip from 'jszip';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT_DIR = process.cwd();

const EXCLUDED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.next',
  '.cache',
  '.aistudio',
]);

const BINARY_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.pdf',
  '.zip',
]);

interface SourceFileEntry {
  path: string;
  size: number;
  category: string;
  isBinary: boolean;
  content?: string;
}

function classifyFile(relPath: string): string {
  if (relPath.startsWith('frontend/')) return 'Frontend';
  if (relPath.startsWith('backend/') || relPath === 'server.ts') return 'Backend';
  if (relPath.startsWith('database/')) return 'Database';
  if (relPath.startsWith('src/assets/')) return 'Assets';
  if (relPath.startsWith('src/')) return 'Frontend';
  return 'Config & Docs';
}

function isExcludedFile(name: string): boolean {
  if (name === '.env' || name === '.env.local') return true;
  if (name.endsWith('.db') || name.endsWith('.db-wal') || name.endsWith('.db-shm')) return true;
  return false;
}

async function collectProjectFiles(
  includeAssets = true
): Promise<Array<{ relPath: string; absPath: string; size: number; isBinary: boolean }>> {
  const results: Array<{ relPath: string; absPath: string; size: number; isBinary: boolean }> = [];

  async function walk(currentDir: string): Promise<void> {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      if (isExcludedFile(entry.name)) continue;

      const absPath = path.join(currentDir, entry.name);
      const relPath = path.relative(ROOT_DIR, absPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        await walk(absPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        const isBinary = BINARY_EXTENSIONS.has(ext);
        if (!includeAssets && isBinary) continue;
        const stat = await fs.stat(absPath);
        results.push({
          relPath,
          absPath,
          size: stat.size,
          isBinary,
        });
      }
    }
  }

  await walk(ROOT_DIR);
  return results;
}

export async function getSourceTree(_req: Request, res: Response): Promise<void> {
  try {
    const rawFiles = await collectProjectFiles(true);
    const files: SourceFileEntry[] = [];
    let totalBytes = 0;

    for (const item of rawFiles) {
      totalBytes += item.size;
      let content: string | undefined;
      if (!item.isBinary && item.size <= 300_000) {
        content = await fs.readFile(item.absPath, 'utf8');
      }
      files.push({
        path: item.relPath,
        size: item.size,
        category: classifyFile(item.relPath),
        isBinary: item.isBinary,
        content,
      });
    }

    res.json({
      projectName: 'pulse-iq',
      totalFiles: files.length,
      totalBytes,
      files,
    });
  } catch (error) {
    console.error('Error building source tree:', error);
    res.status(500).json({ error: 'Unable to read project source tree.' });
  }
}

export async function downloadZipArchive(req: Request, res: Response): Promise<void> {
  try {
    const includeAssets = req.query.includeAssets !== 'false';
    const selectedParam = typeof req.query.paths === 'string' ? req.query.paths : '';
    const selectedSet = selectedParam
      ? new Set(selectedParam.split(',').map((s) => s.trim()).filter(Boolean))
      : null;

    const rawFiles = await collectProjectFiles(includeAssets);
    const zip = new JSZip();
    const rootFolder = zip.folder('pulse-iq');

    if (!rootFolder) {
      res.status(500).json({ error: 'Failed to initialize zip archive.' });
      return;
    }

    let packagedCount = 0;
    for (const item of rawFiles) {
      if (selectedSet && !selectedSet.has(item.relPath)) {
        continue;
      }
      const fileBuffer = await fs.readFile(item.absPath);
      rootFolder.file(item.relPath, fileBuffer);
      packagedCount += 1;
    }

    if (packagedCount === 0) {
      res.status(400).json({ error: 'No matching files selected for archive.' });
      return;
    }

    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="pulse-iq-code.zip"');
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.send(zipBuffer);
  } catch (error) {
    console.error('Error generating zip archive:', error);
    res.status(500).json({ error: 'Failed to generate zip archive.' });
  }
}
