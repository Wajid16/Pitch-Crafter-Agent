# PowerShell script to fix environment variable names
Write-Host "Fixing environment variable names in .env.local..." -ForegroundColor Yellow

$envFile = ".env.local"
if (Test-Path $envFile) {
    $content = Get-Content $envFile -Raw
    
    # Replace SUPABASE_URL with NEXT_PUBLIC_SUPABASE_URL
    $content = $content -replace '^SUPABASE_URL=', 'NEXT_PUBLIC_SUPABASE_URL='
    $content = $content -replace '^SUPABASE_ANON_KEY=', 'NEXT_PUBLIC_SUPABASE_ANON_KEY='
    
    # Save the file
    Set-Content -Path $envFile -Value $content -NoNewline
    
    Write-Host "✅ Fixed environment variable names!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Please verify your .env.local file now contains:" -ForegroundColor Cyan
    Write-Host "  NEXT_PUBLIC_SUPABASE_URL=..." -ForegroundColor Cyan
    Write-Host "  NEXT_PUBLIC_SUPABASE_ANON_KEY=..." -ForegroundColor Cyan
    Write-Host ""
    Write-Host "⚠️  IMPORTANT: Restart your dev server after this change!" -ForegroundColor Yellow
} else {
    Write-Host "❌ .env.local file not found!" -ForegroundColor Red
}

