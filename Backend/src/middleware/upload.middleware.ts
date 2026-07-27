import multer from 'multer';
import type { Request } from 'express';
import { AppError } from './error.middleware.js';

// Store files in memory — we stream the Buffer directly to Google Drive
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'application/pdf',
  'application/x-pdf',
  'audio/mpeg',
  'audio/mp3',
  'audio/x-mp3',
  'audio/mp4',
  'audio/x-m4a',
  'video/mp4',
  'video/x-mp4',
  'video/m4v',
  'video/quicktime',
  'video/x-m4v',
  'video/mpeg',
  'video/avi',
  'video/mkv',
  'video/webm',
]);

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB hard cap (event-level cap enforced in route)

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback
): void {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = (file.originalname || '').split('.').pop()?.toLowerCase() || '';

  const isAllowedMime = ALLOWED_MIME_TYPES.has(mime) || mime.startsWith('video/') || mime.startsWith('audio/') || mime.startsWith('image/') || mime.includes('pdf');
  const isAllowedExt = ['jpg', 'jpeg', 'png', 'pdf', 'mp3', 'mp4', 'm4v', 'mov', 'avi', 'mkv', 'webm'].includes(ext);

  if (isAllowedMime || isAllowedExt) {
    callback(null, true);
  } else {
    callback(
      new AppError(
        `File type "${file.mimetype || ext}" is not allowed. Accepted: JPEG, PDF, MP3, MP4.`,
        400
      )
    );
  }
}

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter,
});
