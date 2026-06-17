# GitHub에 저장소 생성 후 push
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

$gh = Get-Command gh -ErrorAction SilentlyContinue
if (-not $gh) {
  Write-Host "GitHub CLI(gh)가 없습니다. winget install GitHub.cli 로 설치하세요."
  exit 1
}

function Test-GhLoggedIn {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "SilentlyContinue"
  & gh auth status 2>$null | Out-Null
  $loggedIn = ($LASTEXITCODE -eq 0)
  $ErrorActionPreference = $prev
  return $loggedIn
}

if (-not (Test-GhLoggedIn)) {
  Write-Host ""
  Write-Host "GitHub 로그인이 필요합니다. 브라우저가 열리면 로그인 후 Authorize 를 눌러주세요."
  Write-Host ""
  & gh auth login -h github.com -p https -w
  if ($LASTEXITCODE -ne 0) {
    Write-Host "GitHub 로그인에 실패했습니다. 다시 실행해 주세요."
    exit 1
  }
}

if (-not (Test-GhLoggedIn)) {
  Write-Host "GitHub 로그인이 확인되지 않습니다. gh auth login 을 직접 실행해 보세요."
  exit 1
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

$remote = $null
try {
  $remote = git remote get-url origin 2>$null
} catch {
  $remote = $null
}

if (-not $remote) {
  Write-Host ""
  Write-Host "GitHub 저장소를 생성합니다 (이름: pikachu-volleyball-p2p-online)..."
  & gh repo create pikachu-volleyball-p2p-online --public --source=. --remote=origin --push
  if ($LASTEXITCODE -ne 0) {
    Write-Host "저장소 생성/업로드에 실패했습니다. 이미 같은 이름의 저장소가 있으면 GitHub에서 확인하세요."
    exit 1
  }
} else {
  Write-Host "origin 이 이미 있습니다: $remote"
  git push -u origin main
  if ($LASTEXITCODE -ne 0) {
    exit 1
  }
}

Write-Host ""
Write-Host "완료! 저장소 URL:"
& gh repo view --json url -q .url
