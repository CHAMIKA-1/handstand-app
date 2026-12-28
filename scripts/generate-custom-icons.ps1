<#
  Generates public/custom-logo.png, public/icon-192.png, public/icon-512.png,
  and public/apple-touch-icon.png (with clean maskable dark padding) from the
  uploaded custom logo image.

  Usage (PowerShell in D:\dev\handstand-app):
    .\scripts\generate-custom-icons.ps1
#>
param(
  [string]$SourcePath = "C:\Users\amand\.gemini\antigravity\brain\159f30ab-5773-4d4f-8281-af2290119fbb\.user_uploaded\media_1798449963665_504281d0.webp"
)

$ErrorActionPreference = "Stop"
$PublicDir = Join-Path $PSScriptRoot "..\public"
if (-not (Test-Path $PublicDir)) { New-Item -ItemType Directory -Path $PublicDir | Out-Null }

$CustomLogoPng = Join-Path $PublicDir "custom-logo.png"
if (-not (Test-Path $SourcePath)) {
  if (Test-Path $CustomLogoPng) {
    $SourcePath = $CustomLogoPng
  } else {
    Write-Error "Source logo not found at $SourcePath or $CustomLogoPng."
    exit 1
  }
}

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

# Clean maskable padding so Android/iOS home screens never crop the neon border
make_padded(512, 0.06, "icon-512.png")
make_padded(192, 0.06, "icon-192.png")
make_padded(180, 0.05, "apple-touch-icon.png")
print("Generated custom-logo.png, icon-512.png, icon-192.png, apple-touch-icon.png via Python Pillow.")
"@

$python = Get-Command python -ErrorAction SilentlyContinue
if ($python) {
  & $python.Source -c $pyCode $SourcePath $PublicDir
  if ($LASTEXITCODE -eq 0) { exit 0 }
}

$ffmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($ffmpeg) {
  & $ffmpeg.Source -y -i $SourcePath $CustomLogoPng | Out-Null
  & $ffmpeg.Source -y -i $CustomLogoPng -vf "scale=450:450:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "icon-512.png") | Out-Null
  & $ffmpeg.Source -y -i $CustomLogoPng -vf "scale=168:168:force_original_aspect_ratio=decrease,pad=192:192:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "icon-192.png") | Out-Null
  & $ffmpeg.Source -y -i $CustomLogoPng -vf "scale=162:162:force_original_aspect_ratio=decrease,pad=180:180:(ow-iw)/2:(oh-ih)/2:color=#080C14" (Join-Path $PublicDir "apple-touch-icon.png") | Out-Null
  Write-Host "Generated custom-logo.png, icon-512.png, icon-192.png, apple-touch-icon.png via ffmpeg."
  exit 0
}

Write-Warning "Python Pillow or ffmpeg was not found on PATH. Please install Pillow (pip install pillow) or convert $SourcePath to public/custom-logo.png and re-run."
exit 1
