import { google } from 'googleapis';
import http from 'http';
import dotenv from 'dotenv';

dotenv.config();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Error: GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET missing in Backend/.env');
  process.exit(1);
}

// Always use localhost for token generation (Google forbids private raw IP addresses like 10.x.x.x)
const REDIRECT_URI = 'http://localhost:3333/oauth2callback';

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: ['https://www.googleapis.com/auth/drive.file'],
});

console.log('\n======================================================');
console.log('GOOGLE OAUTH REFRESH TOKEN GENERATOR');
console.log('======================================================');
console.log('1. Open the following link in your browser:\n');
console.log(authUrl);
console.log('\n======================================================');
console.log('Listening for automatic callback on http://localhost:3333/oauth2callback ...\n');

const server = http.createServer(async (req, res) => {
  if (req.url?.startsWith('/oauth2callback')) {
    const urlParams = new URL(req.url, 'http://localhost:3333');
    const code = urlParams.searchParams.get('code');

    if (code) {
      try {
        const { tokens } = await oauth2Client.getToken(code);
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<h1 style="color: #10b981; font-family: sans-serif;">Success! Refresh token generated. Check your terminal.</h1>');
        
        console.log('\n======================================================');
        console.log('SUCCESS! Copy the new token below into Backend/.env:');
        console.log('======================================================\n');
        console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`);
        console.log('======================================================\n');
      } catch (err: any) {
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end(`<h1>Error exchanging code: ${err.message}</h1>`);
        console.error('Error exchanging code:', err);
      } finally {
        setTimeout(() => process.exit(0), 1000);
      }
    }
  }
});

server.listen(3333, () => {
  console.log('Ready! Waiting for authorization...');
});
