# ============================================================
# Xenon Backend — Google Cloud Run Deploy Script
# Run this once after gcloud CLI is installed & authenticated
# ============================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$ProjectId,          # e.g. "xenon-society-123"
    [string]$Region = "asia-south1"  # Mumbai — closest to India
)

$SERVICE   = "xenon-backend"
$IMAGE     = "gcr.io/$ProjectId/$SERVICE"

Write-Host "`n🚀 Deploying Xenon Backend to Cloud Run..." -ForegroundColor Cyan
Write-Host "   Project : $ProjectId"
Write-Host "   Region  : $Region"
Write-Host "   Service : $SERVICE`n"

# 1. Set active project
Write-Host "► Setting project..." -ForegroundColor Yellow
gcloud config set project $ProjectId

# 2. Enable required APIs
Write-Host "► Enabling Cloud APIs (Run, Build, Registry)..." -ForegroundColor Yellow
gcloud services enable `
    run.googleapis.com `
    cloudbuild.googleapis.com `
    containerregistry.googleapis.com `
    secretmanager.googleapis.com

# 3. Build & push Docker image via Cloud Build (no local Docker needed)
Write-Host "► Building Docker image via Cloud Build..." -ForegroundColor Yellow
gcloud builds submit --tag "$IMAGE`:latest" .

# 4. Deploy to Cloud Run
Write-Host "► Deploying to Cloud Run ($Region)..." -ForegroundColor Yellow
gcloud run deploy $SERVICE `
    --image "$IMAGE`:latest" `
    --region $Region `
    --platform managed `
    --allow-unauthenticated `
    --port 8080 `
    --memory 512Mi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 10 `
    --concurrency 80 `
    --set-env-vars "PORT=8080,NODE_ENV=production,CORS_ALLOW_ALL=true" `
    --set-env-vars "ADMIN_USERNAME=xenon_admin" `
    --set-env-vars "JWT_EXPIRES_IN=7d" `
    --set-env-vars "GMAIL_SENDER_ADDRESS=noreply@xenonsociety.com"

# 5. Get the deployed URL
$URL = gcloud run services describe $SERVICE --region $Region --format "value(status.url)"
Write-Host "`n✅ Deployed! Service URL: $URL" -ForegroundColor Green
Write-Host "`n⚠️  Next steps:" -ForegroundColor Yellow
Write-Host "   1. Set secrets via GCC Console > Cloud Run > $SERVICE > Edit > Variables & Secrets"
Write-Host "   2. Secrets to add: MONGODB_URI, JWT_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,"
Write-Host "      GOOGLE_REFRESH_TOKEN, GOOGLE_DRIVE_FOLDER_ID, GROQ_API_KEY, ADMIN_PASSWORD_HASH"
Write-Host "   3. Update GOOGLE_CALLBACK_URL to: $URL/api/v1/auth/google/callback"
Write-Host "   4. Add that URL to Google Cloud Console OAuth 2.0 Redirect URIs"
Write-Host "`n🌐 Test: $URL/health`n" -ForegroundColor Cyan
