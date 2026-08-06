import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Send, Save, ExternalLink } from 'lucide-react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { judgeApi } from '../../api/judge.api';
import type { SubmissionDetail, GradingAttribute, Grade } from '../../types';

// ─── Drive Preview URL helper ─────────────────────────────────────────────────

/**
 * Converts a Google Drive share/view link to its /preview embed URL.
 *
 *   Input:  https://drive.google.com/file/d/{id}/view?usp=drivesdk
 *   Output: https://drive.google.com/file/d/{id}/preview
 *
 * The /preview endpoint works for all file types (MP4, MP3, PDF, JPEG)
 * and renders inside an iframe without requiring the viewer to be logged in,
 * as long as the file permission is set to "reader: anyone" (which we do on upload).
 */
function drivePreviewUrl(webViewLink: string): string {
  if (!webViewLink) return '';
  const match = webViewLink.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || webViewLink.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://drive.google.com/file/d/${match[1]}/preview`;
  }
  return webViewLink.replace(/\/(view|edit)(\?.*)?$/, '/preview');
}

const FILE_TYPE_ICON: Record<string, string> = {
  MP4:  'mdi:video',
  MP3:  'mdi:music-circle',
  PDF:  'mdi:file-pdf-box',
  JPEG: 'mdi:image-outline',
};

// ─── Submission Viewer ────────────────────────────────────────────────────────

function SubmissionViewer({ submission }: { submission: SubmissionDetail }) {
  const isFallbackId = Boolean(
    !submission.driveWebViewLink ||
    /\/file\/d\/sub_/i.test(submission.driveWebViewLink) ||
    /id=sub_/i.test(submission.driveWebViewLink) ||
    submission.driveWebViewLink.includes('sub_')
  );

  const previewUrl = isFallbackId ? '' : drivePreviewUrl(submission.driveWebViewLink);

  return (
    <div className="media-viewer">
      {/* Google Drive iframe — renders MP4/MP3/PDF/JPEG natively */}
      <div className="media-viewer__iframe-wrap">
        {isFallbackId ? (
          <div className="media-viewer__fallback">
            <Icon icon="mdi:cloud-off-outline" width={36} className="media-viewer__fallback-icon" />
            <span className="media-viewer__fallback-title">Preview Unavailable</span>
            <span className="media-viewer__fallback-sub">
              This submission was recorded with a local fallback ID (Google Drive API unavailable during upload).
            </span>
          </div>
        ) : (
          <iframe
            src={previewUrl}
            className="media-viewer__iframe"
            title={`Preview: ${submission.originalFileName}`}
            allow="autoplay; fullscreen"
            loading="lazy"
          />
        )}
      </div>

      {/* File meta + open-in-Drive fallback */}
      <div className="media-viewer__footer">
        <span className="media-viewer__file-info">
          <Icon
            icon={FILE_TYPE_ICON[submission.fileType] ?? 'mdi:file'}
            width={16}
            className="media-viewer__file-icon"
          />
          <span className="media-viewer__filename">{submission.originalFileName}</span>
          <span className="media-viewer__size">{submission.fileSizeMB} MB</span>
        </span>
        {!isFallbackId && (
          <a
            href={submission.driveWebViewLink}
            target="_blank"
            rel="noopener noreferrer"
            className="media-viewer__open-btn"
          >
            <ExternalLink size={14} />
            Open in Drive
          </a>
        )}
      </div>
    </div>
  );
}

// ─── Grade Slider Row ─────────────────────────────────────────────────────────

function ScoreRow({
  attr,
  value,
  onChange,
}: {
  attr: GradingAttribute;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="score-row">
      <div className="score-row__header">
        <span className="score-row__name">{attr.attributeName}</span>
        <span className="score-row__values">
          <span className="score-row__current">{value}</span>
          <span className="score-row__max"> / {attr.maxScore}</span>
        </span>
      </div>
      <div className="score-row__slider-wrap">
        <input
          type="range"
          className="score-row__slider"
          id={`score-${attr._id}`}
          min={0}
          max={attr.maxScore}
          step={0.5}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          aria-label={`Score for ${attr.attributeName}`}
        />
      </div>
      <div className="score-row__track-labels">
        <span>0</span>
        <span>{attr.maxScore}</span>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function GradeSubmissionPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission]       = useState<SubmissionDetail | null>(null);
  const [attributes, setAttributes]       = useState<GradingAttribute[]>([]);
  const [scores, setScores]               = useState<Record<string, number>>({});
  const [existingGrade, setExistingGrade] = useState<Grade | null>(null);
  const [isLoading, setIsLoading]         = useState(true);
  const [isSaving, setIsSaving]           = useState(false);
  const [saved, setSaved]                 = useState(false);
  const [error, setError]                 = useState('');

  useEffect(() => {
    if (!submissionId) return;

    import('../../api/client').then(({ default: apiClient }) =>
      apiClient.get<{ success: boolean; data: SubmissionDetail }>(`/submissions/${submissionId}`)
    ).then(async (subRes) => {
      const sub = subRes.data.data;
      setSubmission(sub);

      // Load grading attributes and existing grade in parallel
      const [attrRes, gradeRes] = await Promise.all([
        judgeApi.getGradingAttributes(sub.eventId),
        judgeApi.getMyGrade(submissionId),
      ]);

      const attrs   = attrRes.data.data ?? [];
      const existing = gradeRes.data.data ?? null;
      setAttributes(attrs);
      setExistingGrade(existing);

      // Pre-fill scores from existing grade, defaulting to 0
      const initialScores: Record<string, number> = {};
      attrs.forEach((a) => {
        const found = existing?.scores.find((s) => s.attributeId === a._id);
        initialScores[a._id] = found?.score ?? 0;
      });
      setScores(initialScores);
    }).catch(console.error)
      .finally(() => setIsLoading(false));
  }, [submissionId]);

  async function handleSave() {
    setError('');
    setIsSaving(true);
    try {
      const scorePayload = attributes.map((a) => ({
        attributeId: a._id,
        score: scores[a._id] ?? 0,
      }));
      await judgeApi.submitGrade(submissionId!, scorePayload);
      setSaved(true);
      toast.success(existingGrade ? 'Grade updated.' : 'Grade submitted.');
      setTimeout(() => setSaved(false), 2000);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })
        .response?.data?.error ?? 'Failed to save grade.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  const totalScore = attributes.reduce((sum, a) => sum + (scores[a._id] ?? 0), 0);
  const maxTotal   = attributes.reduce((sum, a) => sum + a.maxScore, 0);

  if (isLoading) return <div className="page-loader"><div className="spinner" /></div>;
  if (!submission) return <div className="page"><p className="error-text">Submission not found.</p></div>;

  return (
    <div className="page grade-page">
      <div className="page-topbar">
        <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={20} />
        </button>
        <h1 className="page-topbar__title">{submission.userName}</h1>
      </div>

      {/* Media viewer */}
      <SubmissionViewer submission={submission} />

      {/* Grading form */}
      <section className="grade-form">
        <div className="grade-form__header">
          <h2 className="section-title">Grading</h2>
          <div className="grade-total">
            <span className="grade-total__score">{totalScore.toFixed(1)}</span>
            <span className="grade-total__max"> / {maxTotal}</span>
          </div>
        </div>

        {error && <div className="alert alert--error" role="alert">{error}</div>}

        {attributes.length === 0 ? (
          <p className="info-text">No grading attributes have been set up for this event.</p>
        ) : (
          <div className="score-list">
            {attributes.map((attr) => (
              <ScoreRow
                key={attr._id}
                attr={attr}
                value={scores[attr._id] ?? 0}
                onChange={(v) => setScores((prev) => ({ ...prev, [attr._id]: v }))}
              />
            ))}
          </div>
        )}

        <button
          id="submit-grade-btn"
          type="button"
          className={`btn btn--full btn--large ${saved ? 'btn--success' : 'btn--amber'}`}
          onClick={handleSave}
          disabled={isSaving || attributes.length === 0}
        >
          {isSaving
            ? <span className="btn__spinner" />
            : saved
            ? <><Save size={18} /> Saved</>
            : <><Send size={18} /> {existingGrade ? 'Update Grade' : 'Submit Grade'}</>
          }
        </button>
      </section>
    </div>
  );
}
