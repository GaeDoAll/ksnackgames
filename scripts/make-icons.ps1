param([string]$OutDir = (Join-Path $PSScriptRoot '..\icons'))
Add-Type -AssemblyName System.Drawing

function New-RoundRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  if ($r -le 0) { $p.AddRectangle((New-Object System.Drawing.RectangleF($x, $y, $w, $h))); return $p }
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

$srcPath = Join-Path $OutDir 'logo-source.jpg'
$srcImg = [System.Drawing.Image]::FromFile($srcPath)
$bgColor = [System.Drawing.Color]::FromArgb(255, 89, 96, 229) # #5960E5

# Emblem crop from 1024x1024 source: x=394..630 (236px), y=276..526 (250px)
$emblemCrop = New-Object System.Drawing.Rectangle(394, 276, 236, 250)

function Draw-IconFromSource([int]$size, [float]$radiusOn512, [float]$innerScale, [bool]$useFullLogo, [string]$outPath) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::Transparent)

  $s = $size / 512.0
  $g.ScaleTransform($s, $s)

  $clipPath = New-RoundRectPath 0 0 512 512 $radiusOn512
  $g.SetClip($clipPath)

  $bgBrush = New-Object System.Drawing.SolidBrush($bgColor)
  $g.FillRectangle($bgBrush, 0, 0, 512, 512)

  if ($useFullLogo) {
    $destSize = 512.0 * $innerScale
    $offset = (512.0 - $destSize) / 2.0
    $g.DrawImage($srcImg, (New-Object System.Drawing.RectangleF($offset, $offset, $destSize, $destSize)), (New-Object System.Drawing.RectangleF(0, 0, $srcImg.Width, $srcImg.Height)), [System.Drawing.GraphicsUnit]::Pixel)
  } else {
    # Draw cropped emblem centered with balanced padding
    $targetH = 380.0 * $innerScale
    $targetW = $targetH * ($emblemCrop.Width / [double]$emblemCrop.Height)
    $dx = (512.0 - $targetW) / 2.0
    $dy = (512.0 - $targetH) / 2.0
    $g.DrawImage($srcImg, (New-Object System.Drawing.RectangleF($dx, $dy, $targetW, $targetH)), $emblemCrop, [System.Drawing.GraphicsUnit]::Pixel)
  }

  $bgBrush.Dispose()
  $clipPath.Dispose()
  $g.Dispose()
  $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Draw-IconFromSource 512 112 1.0 $true  (Join-Path $OutDir 'logo-512.png')
Draw-IconFromSource 192 112 1.0 $false (Join-Path $OutDir 'icon-192.png')
Draw-IconFromSource 512 0   0.78 $false (Join-Path $OutDir 'maskable-512.png')
Draw-IconFromSource 180 0   0.88 $false (Join-Path $OutDir 'apple-touch-icon.png')
Draw-IconFromSource 48  112 1.06 $false (Join-Path $OutDir 'favicon-48.png')
Draw-IconFromSource 32  112 1.08 $false (Join-Path $OutDir 'favicon-32.png')
Draw-IconFromSource 16  112 1.12 $false (Join-Path $OutDir 'favicon-16.png')

$srcImg.Dispose()
Get-ChildItem $OutDir -Filter *.png | Select-Object Name, Length
