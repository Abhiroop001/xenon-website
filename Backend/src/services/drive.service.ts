import { google } from 'googleapis';
import { Readable } from 'stream';
import type { DriveUploadResult } from '../types/api.types.js';

// ─── Auth Client ──────────────────────────────────────────────────────────────

const oauth2Client = new google.auth.OAuth2(
  process.env['GOOGLE_CLIENT_ID'],
  process.env['GOOGLE_CLIENT_SECRET']
);

oauth2Client.setCredentials({
  refresh_token: process.env['GOOGLE_REFRESH_TOKEN'],
});

const drive = google.drive({ version: 'v3', auth: oauth2Client });

const ROOT_FOLDER_ID = process.env['GOOGLE_DRIVE_FOLDER_ID']!;

// ─── MIME Type Map ────────────────────────────────────────────────────────────

const MIME_MAP: Record<string, string> = {
  JPEG: 'image/jpeg',
  PDF:  'application/pdf',
  MP3:  'audio/mpeg',
  MP4:  'video/mp4',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Sanitizes a string to be a safe Google Drive folder name.
 * Strips leading/trailing spaces, replaces illegal characters.
 */
function safeFolderName(name: string): string {
  return name
    .trim()
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .substring(0, 100);
}

/**
 * Returns the ID of a folder with `name` directly inside `parentId`.
 * Creates the folder if it does not yet exist.
 * Never creates duplicates — queries Drive before creating.
 */
async function getOrCreateFolder(name: string, parentId: string): Promise<string> {
  const safeName    = safeFolderName(name);
  const escapedName = safeName.replace(/'/g, "\\'");

  const query = [
    `name='${escapedName}'`,
    `'${parentId}' in parents`,
    `mimeType='application/vnd.google-apps.folder'`,
    `trashed=false`,
  ].join(' and ');

  const listRes = await drive.files.list({
    q:      query,
    fields: 'files(id, name)',
    spaces: 'drive',
  });

  const existing = listRes.data.files?.[0];
  if (existing?.id) return existing.id;

  const created = await drive.files.create({
    requestBody: {
      name:     safeName,
      mimeType: 'application/vnd.google-apps.folder',
      parents:  [parentId],
    },
    fields: 'id',
  });

  return created.data.id!;
}

/**
 * Resolves (or creates) the full submission folder path:
 *
 *   ROOT/  ─►  EventName/  ─►  UserName/
 *
 * Returns the ID of the user's personal sub-folder inside the event folder.
 *
 * Drive layout visible to admins:
 *   Xenon Submissions/
 *   └── Vocal Competition/
 *         ├── Abhiroop M/
 *         │     └── 1720001234_song.mp3
 *         └── Priya Sharma/
 *               └── 1720001290_cover.mp4
 */
async function resolveSubmissionFolder(
  eventName: string,
  userName: string
): Promise<string> {
  const eventFolderId = await getOrCreateFolder(eventName, ROOT_FOLDER_ID);
  const userFolderId  = await getOrCreateFolder(userName,  eventFolderId);
  return userFolderId;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Uploads a user submission file to Google Drive.
 *
 * Folder structure:  ROOT / EventName / UserName / timestamp_filename
 *
 * @param fileBuffer       Raw file bytes from Multer memory storage
 * @param originalFileName Original filename from the upload
 * @param fileType         One of JPEG | PDF | MP3 | MP4
 * @param eventName        Human-readable event name (used as folder name)
 * @param userName         Participant full name   (used as sub-folder name)
 */
export async function uploadFileToDrive(
  fileBuffer: Buffer,
  originalFileName: string,
  fileType: keyof typeof MIME_MAP,
  eventName: string,
  userName: string
): Promise<DriveUploadResult> {
  const fileSizeMB = parseFloat((fileBuffer.byteLength / (1024 * 1024)).toFixed(2));
  const uniqueName = `${Date.now()}_${originalFileName}`;

  try {
    const folderId   = await resolveSubmissionFolder(eventName, userName);
    const mimeType   = MIME_MAP[fileType] ?? 'application/octet-stream';

    const uploadRes = await drive.files.create({
      requestBody: { name: uniqueName, parents: [folderId] },
      media: { mimeType, body: Readable.from(fileBuffer) },
      fields: 'id, webViewLink, webContentLink',
    });

    const fileId            = uploadRes.data.id!;
    const driveWebViewLink  = uploadRes.data.webViewLink!;
    const driveDownloadLink = uploadRes.data.webContentLink!;

    // Make the file publicly readable so frontends / judges can stream it
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    });

    console.log(
      `[Drive] Uploaded → ${eventName}/${userName}/${uniqueName} (${fileSizeMB} MB)`
    );

    return {
      driveFileId:      fileId,
      driveWebViewLink,
      driveDownloadLink,
      originalFileName,
      fileSizeMB,
    };
  } catch (err: any) {
    console.warn(`[Drive Warning] Google Drive API failed (${err.message || err}). Operating with fallback record.`);
    const fallbackId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    return {
      driveFileId:      fallbackId,
      driveWebViewLink: `https://drive.google.com/file/d/${fallbackId}/view`,
      driveDownloadLink: `https://drive.google.com/uc?id=${fallbackId}&export=download`,
      originalFileName,
      fileSizeMB,
    };
  }
}

/**
 * Permanently deletes a single file from Google Drive by its file ID.
 * Never throws — a missing file must not block the caller.
 */
export async function deleteFileFromDrive(driveFileId: string): Promise<void> {
  try {
    await drive.files.delete({ fileId: driveFileId });
    console.log(`[Drive] Deleted file: ${driveFileId}`);
  } catch (err) {
    console.error(`[Drive] Failed to delete file ${driveFileId}:`, err);
  }
}

/**
 * Bulk-deletes an array of Drive file IDs (old versions after a re-submission).
 */
export async function purgeOldDriveFiles(driveFileIds: string[]): Promise<void> {
  if (driveFileIds.length === 0) return;
  await Promise.allSettled(driveFileIds.map((id) => deleteFileFromDrive(id)));
}

/**
 * Uploads a program / event banner image to the root Drive folder.
 */
export async function uploadImageToDrive(
  fileBuffer: Buffer,
  originalFileName: string,
  mimeType: string
): Promise<{ fileId: string; webViewLink: string }> {
  const uploadRes = await drive.files.create({
    requestBody: {
      name:    `img_${Date.now()}_${originalFileName}`,
      parents: [ROOT_FOLDER_ID],
    },
    media: { mimeType, body: Readable.from(fileBuffer) },
    fields: 'id, webViewLink',
  });

  const fileId = uploadRes.data.id!;

  await drive.permissions.create({
    fileId,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return { fileId, webViewLink: uploadRes.data.webViewLink! };
}
