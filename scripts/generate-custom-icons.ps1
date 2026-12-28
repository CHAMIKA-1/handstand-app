<#
  Converts public/custom-logo.png.webp into real PNG assets:
    - public/custom-logo.png (full resolution PNG)
    - public/icon-512.png (512x512 with clean #080C14 maskable padding)
    - public/icon-192.png (192x192 with clean #080C14 maskable padding)
    - public/apple-touch-icon.png (180x180 with clean #080C14 padding)
    - public/favicon.png (64x64 crisp favicon)
  And removes public/custom-logo.png.webp once all PNGs are verified.

  Usage (PowerShell inside D:\dev\handstand-app):
    .\scripts\generate-custom-icons.ps1
#>

$ErrorActionPreference = "Stop"
$PublicDir = Resolve-Path (Join-Path $PSScriptRoot "..\public")
$WebpSource = Join-Path $PublicDir "custom-logo.png.webp"
$CustomLogoPng = Join-Path $PublicDir "custom-logo.png"

$SourcePath = if (Test-Path $WebpSource) {
  $WebpSource
} elseif (Test-Path $CustomLogoPng) {
  $CustomLogoPng
} else {
  Write-Error "Neither public/custom-logo.png.webp nor public/custom-logo.png was found."
  exit 1
}

$OutputFiles = @(
  (Join-Path $PublicDir "custom-logo.png"),
  (Join-Path $PublicDir "icon-512.png"),
  (Join-Path $PublicDir "icon-192.png"),
  (Join-Path $PublicDir "apple-touch-icon.png"),
  (Join-Path $PublicDir "favicon.png")
)

$converted = $false

# 1. Try Python + Pillow (native WebP -> PNG with Lanczos resampling)
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $converted -and $python) {
  $pyCode = @"
import os, sys
from PIL import Image

src = sys.argv[1]
pub = sys.argv[2]
bg = (8, 12, 20, 255)  # #080C14

img = Image.open(src).convert("RGBA")
img.save(os.path.join(pub, "custom-logo.png"), "PNG")

def make_padded(size, pad_ratio, filename):
    canvas = Image.new("RGBA", (size, size), bg)
    inner = int(round(size * (1.0 - pad_ratio * 2)))
    resized = img.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (size - inner) // 2
    canvas.paste(resized, (offset, offset), resized)
    canvas.save(os.path.join(pub, filename), "PNG")

make_padded(512, 0.06, "icon-512.png")
make_padded(192, 0.06, "icon-192.png")
make_padded(180, 0.05, "apple-touch-icon.png")
make_padded(64, 0.02, "favicon.png")
print("Generated all PNG icons via Python Pillow.")
"@
  try {
    & $python.Source -c $pyCode $SourcePath $PublicDir
    if ($LASTEXITCODE -eq 0) { $converted = $true }
  } catch {
    Write-Host "Python Pillow unavailable, trying next converter..."
  }
}

# 2. Try ffmpeg
$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $converted -and $ffmpeg) {
  & $ffmpeg.Source -y -loglevel error -i $SourcePath $CustomLogoPng
  & $ffmpeg.Source -y -loglevel error -i $CustomLogoPng -vf "scale=450:450:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "icon-512.png")
  & $ffmpeg.Source -y -loglevel error -i $CustomLogoPng -vf "scale=168:168:force_original_aspect_ratio=decrease,pad=192:192:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "icon-192.png")
  & $ffmpeg.Source -y -loglevel error -i $CustomLogoPng -vf "scale=162:162:force_original_aspect_ratio=decrease,pad=180:180:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "apple-touch-icon.png")
  & $ffmpeg.Source -y -loglevel error -i $CustomLogoPng -vf "scale=62:62:force_original_aspect_ratio=decrease,pad=64:64:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "favicon.png")
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Generated all PNG icons via ffmpeg."
    $converted = $true
  }
}

# 3. Try Node + sharp via npx fallback
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $converted -and $node) {
  Write-Host "Using Node sharp fallback via npx..."
  $nodeScript = @"
const path = require('path');
const sharp = require('sharp');
const src = process.argv[1];
const pub = process.argv[2];
const bg = { r: 8, g: 12, b: 20, alpha: 1 };

async function run() {
  await sharp(src).png().toFile(path.join(pub, 'custom-logo.png'));
  const targets = [
    { file: 'icon-512.png', size: 512, pad: 31 },
    { file: 'icon-192.png', size: 192, pad: 12 },
    { file: 'apple-touch-icon.png', size: 180, pad: 9 },
    { file: 'favicon.png', size: 64, pad: 1 },
  ];
  for (const t of targets) {
    const inner = t.size - t.pad * 2;
    await sharp(src)
      .resize(inner, inner, { fit: 'contain', background: bg })
      .extend({ top: t.pad, bottom: t.pad, left: t.pad, right: t.pad, background: bg })
      .png()
      .toFile(path.join(pub, t.file));
  }
  console.log('Generated all PNG icons via sharp.');
}
run().catch((err) => { console.error(err); process.exit(1); });
"@
  $tmpJs = Join-Path $env:TEMP "gen-handstand-icons.cjs"
  Set-Content -Path $tmpJs -Value $nodeScript -Encoding UTF8
  & npx --yes -p sharp node $tmpJs $SourcePath $PublicDir
  Remove-Item $tmpJs -ErrorAction SilentlyContinue
  if ($LASTEXITCODE -eq 0) { $converted = $true }
}

if (-not $converted) {
  Write-Error "Could not convert WebP automatically. Install Pillow (pip install pillow), ffmpeg, or Node/npx and re-run."
  exit 1
}

# Verify all 5 PNG files exist and are non-empty, then remove the double-extension .webp file
foreach ($f in $OutputFiles) {
  if (-not (Test-Path $f) -or ((Get-Item $f).Length -le 0)) {
    Write-Error "Expected PNG output missing or empty: $f"
    exit 1
  }
}

if (Test-Path $WebpSource) {
  Remove-Item -Path $WebpSource -Force
  Write-Host "Removed old double-extension file: public/custom-logo.png.webp"
}

Write-Host "All custom PNG icons are ready!"
