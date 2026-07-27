import 'dotenv/config';
import { google } from 'googleapis';

async function testDriveAuth() {
  console.log('Testing Google Drive API Credentials...');
  console.log('Client ID:', process.env.GOOGLE_CLIENT_ID ? 'PRESENT' : 'MISSING');
  console.log('Client Secret:', process.env.GOOGLE_CLIENT_SECRET ? 'PRESENT' : 'MISSING');
  console.log('Refresh Token:', process.env.GOOGLE_REFRESH_TOKEN ? 'PRESENT' : 'MISSING');
  console.log('Drive Folder ID:', process.env.GOOGLE_DRIVE_FOLDER_ID ? process.env.GOOGLE_DRIVE_FOLDER_ID : 'MISSING');

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });

  const drive = google.drive({ version: 'v3', auth: oauth2Client });

  try {
    const res = await drive.files.get({
      fileId: process.env.GOOGLE_DRIVE_FOLDER_ID,
      fields: 'id, name',
    });
    console.log('✅ Google Drive Root Folder Access SUCCESS!');
    console.log('Folder Name:', res.data.name);
    console.log('Folder ID:', res.data.id);
  } catch (error: any) {
    console.error('❌ Google Drive Error:', error.message || error);
    if (error.response?.data) {
      console.error('API Response Data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

testDriveAuth();
