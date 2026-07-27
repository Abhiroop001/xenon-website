import { useState, useRef, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Upload, X, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { submissionsApi } from '../../api/submissions.api';
import { eventsApi } from '../../api/events.api';
import type { Event, Submission, AllowedFileType } from '../../types';

// ─── Constants ────────────────────────────────────────────────────────────────

const MIME_MAP: Record<AllowedFileType, string[]> = {
  JPEG: ['image/jpeg', 'image/jpg'],
  PDF:  ['application/pdf'],
  MP3:  ['audio/mpeg', 'audio/mp3'],
  MP4:  ['video/mp4'],
};

const EXT_MAP: Record<AllowedFileType, string> = {
  JPEG: '.jpg / .jpeg',
  PDF:  '.pdf',
  MP3:  '.mp3',
  MP4:  '.mp4',
};

const FILE_ICONS: Record<AllowedFileType, string> = {
  JPEG: 'mdi:image',
  PDF:  'mdi:file-pdf-box',
  MP3:  'mdi:music-note',
  MP4:  'mdi:video',
};

const FILE_COLORS: Record<AllowedFileType, string> = {
  JPEG: '#06b6d4',
  PDF:  '#ef4444',
  MP3:  '#8b5cf6',
  MP4:  '#f59e0b',
};

// ─── Progress Ring ────────────────────────────────────────────────────────────

function ProgressRing({ percent }: { percent: number }) {
  const R   = 54;
  const C   = 2 * Math.PI * R;
  const off = C - (percent / 100) * C;

  return (
    <div className="progress-ring-wrap" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <svg width={128} height={128} viewBox="0 0 128 128">
        {/* Track */}
        <circle cx={64} cy={64} r={R} fill="none" stroke="var(--clr-surface-2)" strokeWidth={10} />
        {/* Progress */}
        <circle
          cx={64} cy={64} r={R}
          fill="none"
          stroke="var(--clr-accent)"
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={off}
          style={{ transition: 'stroke-dashoffset 0.3s ease', transform: 'rotate(-90deg)', transformOrigin: '64px 64px' }}
        />
      </svg>
      <span className="progress-ring-wrap__pct">{percent}%</span>
    </div>
  );
}

// ─── File Preview ─────────────────────────────────────────────────────────────

function FilePreview({ file, fileType, onRemove }: {
  file: File;
  fileType: AllowedFileType;
  onRemove: () => void;
}) {
  const sizeMB = (file.size / 1024 / 1024).toFixed(2);

  return (
    <div className="file-preview">
      <div className="file-preview__icon-wrap" style={{ background: `${FILE_COLORS[fileType]}18`, color: FILE_COLORS[fileType] }}>
        <Icon icon={FILE_ICONS[fileType]} width={32} />
      </div>
      <div className="file-preview__info">
        <p className="file-preview__name">{file.name}</p>
        <p className="file-preview__meta">{fileType} · {sizeMB} MB</p>
      </div>
      <button
        className="file-preview__remove"
        onClick={onRemove}
        aria-label="Remove selected file"
        type="button"
      >
        <X size={18} />
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type UploadState = 'idle' | 'uploading' | 'success' | 'error';

export default function SubmissionPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate    = useNavigate();

  const [event, setEvent]           = useState<Event | null>(null);
  const [existing, setExisting]     = useState<Submission | null>(null);
  const [isLoading, setIsLoading]   = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileType, setFileType]         = useState<AllowedFileType | null>(null);
  const [dragOver, setDragOver]         = useState(false);
  const [validationErr, setValidationErr] = useState('');

  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [progress, setProgress]       = useState(0);
  const [resultLink, setResultLink]   = useState('');
  const [showOverwriteWarning, setShowOverwriteWarning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load event + existing submission
  useEffect(() => {
    if (!eventId) return;
    Promise.all([
      eventsApi.getById(eventId),
      submissionsApi.getMySubmission(eventId),
    ]).then(([eRes, sRes]) => {
      setEvent(eRes.data.data ?? null);
      setExisting(sRes.data.data ?? null);
    }).catch(() => toast.error('Failed to load event details.'))
      .finally(() => setIsLoading(false));
  }, [eventId]);

  // ─── Validation ────────────────────────────────────────────────────────────

  const validateFile = useCallback((file: File): { ok: boolean; type: AllowedFileType | null; err: string } => {
    if (!event) return { ok: false, type: null, err: 'Event not loaded.' };

    let detectedType: AllowedFileType | null = null;

    for (const ft of event.allowedFileTypes) {
      if (MIME_MAP[ft].includes(file.type.toLowerCase())) { detectedType = ft; break; }
    }

    if (!detectedType) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      if ((ext === 'jpg' || ext === 'jpeg' || ext === 'png') && event.allowedFileTypes.includes('JPEG')) detectedType = 'JPEG';
      else if (ext === 'pdf' && event.allowedFileTypes.includes('PDF')) detectedType = 'PDF';
      else if (ext === 'mp3' && event.allowedFileTypes.includes('MP3')) detectedType = 'MP3';
      else if (ext === 'mp4' && event.allowedFileTypes.includes('MP4')) detectedType = 'MP4';
    }

    if (!detectedType) {
      const allowed = event.allowedFileTypes.map((t) => EXT_MAP[t]).join(', ');
      return { ok: false, type: null, err: `Invalid file type. Allowed: ${allowed}` };
    }

    const sizeMB = file.size / 1024 / 1024;
    if (sizeMB > event.maxFileSizeMB) {
      return { ok: false, type: null, err: `File too large (${sizeMB.toFixed(1)} MB). Max: ${event.maxFileSizeMB} MB` };
    }

    return { ok: true, type: detectedType, err: '' };
  }, [event]);

  function pickFile(file: File) {
    setValidationErr('');
    const { ok, type, err } = validateFile(file);
    if (!ok) { setValidationErr(err); return; }
    setSelectedFile(file);
    setFileType(type);
    setUploadState('idle');
    setProgress(0);
  }

  // ─── Drop Zone ──────────────────────────────────────────────────────────────

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) pickFile(file);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) pickFile(file);
    e.target.value = '';
  }

  // ─── Upload ─────────────────────────────────────────────────────────────────

  async function doUpload() {
    if (!selectedFile || !eventId) return;
    setShowOverwriteWarning(false);
    setUploadState('uploading');
    setProgress(0);

    try {
      const res = await submissionsApi.upload(eventId, selectedFile, (pct) => setProgress(pct));
      const { driveWebViewLink } = res.data.data!;
      setResultLink(driveWebViewLink);
      setUploadState('success');
      toast.success('Submission uploaded successfully.');
      setExisting(null); // refresh state
    } catch (err: unknown) {
      setUploadState('error');
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Upload failed. Please try again.';
      setValidationErr(msg);
      toast.error(msg);
    }
  }

  function handleUpload() {
    if (existing) {
      setShowOverwriteWarning(true);
    } else {
      doUpload();
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!event)   return <div className="page"><p className="error-text">Event not found.</p></div>;

  const allowedExtensions = event.allowedFileTypes.map((t) => EXT_MAP[t]).join(', ');
  const acceptAttr        = event.allowedFileTypes.flatMap((t) => MIME_MAP[t]).join(',');

  return (
    <div className="page upload-page">
      <div className="page-topbar">
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="page-topbar__title">
          {existing ? 'Update Submission' : 'Upload Submission'}
        </h1>
      </div>

      {/* Event tag */}
      <div className="upload-event-tag">
        <Icon icon="mdi:calendar-check" width={14} />
        {event.name}
      </div>

      {/* Existing submission notice */}
      {existing && uploadState === 'idle' && (
        <div className="upload-existing">
          <CheckCircle size={16} className="upload-existing__icon" />
          <div>
            <p className="upload-existing__title">You have an existing submission</p>
            <p className="upload-existing__file">{existing.originalFileName}</p>
            <p className="upload-existing__note">Uploading a new file will replace it.</p>
          </div>
        </div>
      )}

      {/* Overwrite confirmation */}
      {showOverwriteWarning && (
        <div className="overwrite-warning">
          <AlertCircle size={18} className="overwrite-warning__icon" />
          <div className="overwrite-warning__body">
            <p className="overwrite-warning__title">Replace existing submission?</p>
            <p className="overwrite-warning__desc">
              Your previous file will be permanently deleted from Drive and replaced with the new one.
            </p>
          </div>
          <div className="overwrite-warning__actions">
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => setShowOverwriteWarning(false)}
            >
              Cancel
            </button>
            <button
              id="confirm-overwrite-btn"
              className="btn btn--danger btn--sm"
              onClick={doUpload}
            >
              Replace
            </button>
          </div>
        </div>
      )}

      {/* Upload States */}
      {uploadState === 'uploading' && (
        <div className="upload-progress-wrap">
          <ProgressRing percent={progress} />
          <p className="upload-progress-wrap__label">Uploading to Google Drive…</p>
          <p className="upload-progress-wrap__sublabel">Do not close this page</p>
        </div>
      )}

      {uploadState === 'success' && (
        <div className="upload-success">
          <div className="upload-success__icon-wrap">
            <CheckCircle size={48} className="upload-success__icon" />
          </div>
          <h2 className="upload-success__title">Submission Received</h2>
          <p className="upload-success__desc">Your file has been securely uploaded.</p>
          {resultLink && (
            <a href={resultLink} target="_blank" rel="noopener noreferrer" className="btn btn--accent">
              <Icon icon="mdi:open-in-new" width={16} />
              View on Drive
            </a>
          )}
          <button
            className="btn btn--ghost btn--full"
            onClick={() => { setUploadState('idle'); setSelectedFile(null); setFileType(null); setProgress(0); }}
          >
            <RefreshCw size={16} />
            Upload Another
          </button>
          <button
            id="back-to-event-btn"
            className="btn btn--primary btn--full"
            onClick={() => navigate(`/events/${eventId}`)}
          >
            Back to Event
          </button>
        </div>
      )}

      {uploadState !== 'uploading' && uploadState !== 'success' && (
        <>
          {/* Drop Zone */}
          {!selectedFile && (
            <div
              id="upload-dropzone"
              className={`dropzone ${dragOver ? 'dropzone--over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Drop file or click to browse"
              onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptAttr}
                onChange={handleFileInput}
                className="dropzone__input"
                id="file-input"
                aria-label="Select file"
              />
              <div className="dropzone__content">
                <div className={`dropzone__icon-ring ${dragOver ? 'dropzone__icon-ring--over' : ''}`}>
                  <Upload size={32} className="dropzone__icon" />
                </div>
                <p className="dropzone__primary">
                  {dragOver ? 'Drop it here' : 'Tap to select file'}
                </p>
                <p className="dropzone__secondary">or drag and drop</p>
                <div className="dropzone__types">
                  {event.allowedFileTypes.map((ft) => (
                    <span key={ft} className="type-chip">
                      <Icon icon={FILE_ICONS[ft]} width={12} style={{ color: FILE_COLORS[ft] }} />
                      {ft}
                    </span>
                  ))}
                </div>
                <p className="dropzone__limit">Max {event.maxFileSizeMB} MB</p>
              </div>
            </div>
          )}

          {/* Validation error */}
          {validationErr && (
            <div className="alert alert--error" role="alert">
              <AlertCircle size={15} /> {validationErr}
            </div>
          )}

          {/* File selected */}
          {selectedFile && fileType && (
            <>
              <FilePreview
                file={selectedFile}
                fileType={fileType}
                onRemove={() => { setSelectedFile(null); setFileType(null); setValidationErr(''); setUploadState('idle'); }}
              />
              <button
                id="upload-submit-btn"
                className="btn btn--accent btn--full btn--large"
                onClick={handleUpload}
              >
                <Upload size={20} />
                {existing ? 'Replace Submission' : 'Upload Submission'}
              </button>
            </>
          )}

          {/* Upload error — retry */}
          {uploadState === 'error' && selectedFile && (
            <button
              className="btn btn--ghost btn--full"
              onClick={doUpload}
            >
              <RefreshCw size={16} />
              Retry Upload
            </button>
          )}
        </>
      )}

      {/* Format guide */}
      <div className="format-guide">
        <p className="format-guide__title">Accepted formats</p>
        <p className="format-guide__value">{allowedExtensions}</p>
        <p className="format-guide__title" style={{ marginTop: 8 }}>Maximum size</p>
        <p className="format-guide__value">{event.maxFileSizeMB} MB</p>
      </div>
    </div>
  );
}
