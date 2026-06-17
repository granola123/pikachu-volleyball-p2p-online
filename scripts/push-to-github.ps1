# GitHub에 저장소 생성 후 push
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

$gh = Get-Command gh -ErrorAction SilentlyContinue
if (-not $gh) {
  Write-Host "GitHub CLI(gh)가 없습니다. winget install GitHub.cli 로 설치하세요."
  exit 1
}

$auth = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host "GitHub 로그인이 필요합니다. 브라우저에서 로그인해 주세요..."
  gh auth login -h github.com -p https -w
}

if (-not (Test-Path ".git")) {
  git init
  git branch -M main
}

if (-not (Test-Path "src\resources\js\data_channel\firebase_config.js")) {
  Copy-Item "src\resources\js\data_channel\firebase_config.example.js" `
    "src\resources\js\data_channel\firebase_config.js"
  Write-Host "firebase_config.js 를 example에서 복사했습니다. npm run setup 으로 수정하세요."
}

git add -A
$status = git status --porcelain
if ($status) {
  git commit -m "Pikachu Volleyball online: friend play + WebSocket relay for corporate WiFi"
}

$remote = git remote get-url origin 2>$null
if (-not $remote) {
  Write-Host ""
  Write-Host "GitHub 저장소를 생성합니다 (이름: pikachu-volleyball-p2p-online)..."
  gh repo create pikachu-volleyball-p2p-online --public --source=. --remote=origin --push
} else {
  Write-Host "origin 이 이미 있습니다: $remote"
  git push -u origin main
}

Write-Host ""
Write-Host "완료! 저장소 URL:"
gh repo view --web 2>$null
gh repo view --json url -q .url
