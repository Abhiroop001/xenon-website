import nodemailer from 'nodemailer';
import { google } from 'googleapis';

// ─── OAuth2 Client ────────────────────────────────────────────────────────────

const oauth2Client = new google.auth.OAuth2(
  process.env['GOOGLE_CLIENT_ID'],
  process.env['GOOGLE_CLIENT_SECRET'],
  'https://developers.google.com/oauthplayground'
);

oauth2Client.setCredentials({
  refresh_token: process.env['GOOGLE_REFRESH_TOKEN'],
});

// ─── Transporter Factory ──────────────────────────────────────────────────────

async function createTransporter() {
  const { token } = await oauth2Client.getAccessToken();

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type:         'OAuth2',
      user:         process.env['GMAIL_SENDER_ADDRESS'],
      clientId:     process.env['GOOGLE_CLIENT_ID'],
      clientSecret: process.env['GOOGLE_CLIENT_SECRET'],
      refreshToken: process.env['GOOGLE_REFRESH_TOKEN'],
      accessToken:  token ?? undefined,
    },
  } as nodemailer.TransportOptions);
}

// ─── Email Templates ──────────────────────────────────────────────────────────

interface JudgeCredentialsPayload {
  to: string;
  judgeName: string;
  judgeId: string;
  password: string;
  assignedEvents: string[];
}

interface RegistrationConfirmPayload {
  to: string;
  userName: string;
  eventName: string;
  programName: string;
  startDate: string;
}

// ─── Public Senders ───────────────────────────────────────────────────────────

export async function sendJudgeCredentials(payload: JudgeCredentialsPayload): Promise<void> {
  try {
    const transporter = await createTransporter();
    const eventList = payload.assignedEvents.map((e) => `<li>${e}</li>`).join('');

    await transporter.sendMail({
      from:    `"Xenon Society" <${process.env['GMAIL_SENDER_ADDRESS']}>`,
      to:      payload.to,
      subject: 'Your Judge Access Credentials — Xenon Society',
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: auto;">
          <h2>Welcome, ${payload.judgeName}</h2>
          <p>You have been assigned as a judge for the following event(s):</p>
          <ul>${eventList}</ul>
          <p>Use the credentials below to log in to the Judge Portal:</p>
          <table style="border-collapse: collapse; width: 100%;">
            <tr>
              <td style="padding: 8px; font-weight: bold;">Judge ID</td>
              <td style="padding: 8px; font-family: monospace;">${payload.judgeId}</td>
            </tr>
            <tr>
              <td style="padding: 8px; font-weight: bold;">Password</td>
              <td style="padding: 8px; font-family: monospace;">${payload.password}</td>
            </tr>
          </table>
          <p style="color: #888; font-size: 12px; margin-top: 24px;">
            Please keep your credentials confidential. Do not share them with anyone.
          </p>
          <p style="color: #888; font-size: 12px;">— Xenon Society Administration</p>
        </div>
      `,
    });
  } catch (err: any) {
    console.warn(`[Mail Warning] Could not send judge credentials to ${payload.to}: ${err.message || err}`);
  }
}

export async function sendRegistrationConfirmation(
  payload: RegistrationConfirmPayload
): Promise<void> {
  try {
    const transporter = await createTransporter();

    await transporter.sendMail({
      from:    `"Xenon Society" <${process.env['GMAIL_SENDER_ADDRESS']}>`,
      to:      payload.to,
      subject: `Registration Confirmed — ${payload.eventName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: auto;">
          <h2>Registration Confirmed</h2>
          <p>Hello <strong>${payload.userName}</strong>,</p>
          <p>
            Your registration for <strong>${payload.eventName}</strong> under
            <strong>${payload.programName}</strong> has been confirmed.
          </p>
          <p>The event is scheduled to begin on <strong>${payload.startDate}</strong>.</p>
          <p style="color: #888; font-size: 12px; margin-top: 24px;">— Xenon Society</p>
        </div>
      `,
    });
  } catch (err: any) {
    console.warn(`[Mail Warning] Could not send registration confirmation to ${payload.to}: ${err.message || err}`);
  }
}
