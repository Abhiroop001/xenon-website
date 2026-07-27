import 'dotenv/config';
import { google } from 'googleapis';
import readline from 'readline';

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'https://developers.google.com/oauthplayground' // redirect URI
);

const scopes = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes,
  prompt: 'consent', // Forces new refresh_token generation
});

console.log('\n======================================================');
console.log('🔑 GOOGLE DRIVE REFRESH TOKEN GENERATOR');
console.log('======================================================\n');
console.log('1. Open this URL in your browser:\n');
console.log(authUrl);
console.log('\n2. Sign in & click "Allow".');
console.log('3. Copy the code from the browser and paste it below:\n');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('Enter authorization code: ', async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code.trim());
    console.log('\n======================================================');
    console.log('🎉 SUCCESS! HERE IS YOUR NEW REFRESH TOKEN:');
    console.log('======================================================\n');
    console.log('GOOGLE_REFRESH_TOKEN=' + tokens.refresh_token);
    console.log('\n======================================================\n');
  } catch (err: any) {
    console.error('❌ Error retrieving access token:', err.message || err);
  }
  rl.close();
});
