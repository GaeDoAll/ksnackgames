param([string]$OutDir)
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

# Draws the logo on a 512 design grid. $radius = corner radius (0 = full bleed for maskable),
# $inner = scale of the artwork (maskable keeps art inside the 80% safe zone).
function Draw-Logo([int]$size, [float]$radius, [float]$inner, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'; $g.InterpolationMode = 'HighQualityBicubic'
  $g.Clear([System.Drawing.Color]::Transparent)
  $s = $size / 512.0
  $g.ScaleTransform($s, $s)

  $bgRect = New-Object System.Drawing.RectangleF(0, 0, 512, 512)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($bgRect, [System.Drawing.Color]::FromArgb(255, 255, 194, 77), [System.Drawing.Color]::FromArgb(255, 255, 122, 26), 45)
  $bgPath = New-RoundRectPath 0 0 512 512 $radius
  $g.FillPath($brush, $bgPath)

  # scale artwork around center
  $g.TranslateTransform(256, 256); $g.ScaleTransform($inner, $inner); $g.TranslateTransform(-256, -256)

  $kernel = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 248, 231))
  foreach ($c in @(@(196,150,46), @(256,118,52), @(318,150,46), @(226,186,40), @(290,186,40))) {
    $g.FillEllipse($kernel, $c[0]-$c[2], $c[1]-$c[2], $c[2]*2, $c[2]*2)
  }
  $dark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 11, 14, 20))
  $box = New-Object System.Drawing.Drawing2D.GraphicsPath
  $box.AddPolygon([System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF(146,196)), (New-Object System.Drawing.PointF(366,196)),
    (New-Object System.Drawing.PointF(338,425)), (New-Object System.Drawing.PointF(174,425))))
  $g.FillPath($dark, $box)
  $red = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 229, 72, 77))
  $g.FillPolygon($red, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF(190,196)),(New-Object System.Drawing.PointF(218,196)),(New-Object System.Drawing.PointF(226,425)),(New-Object System.Drawing.PointF(204,425))))
  $g.FillPolygon($red, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF(294,196)),(New-Object System.Drawing.PointF(322,196)),(New-Object System.Drawing.PointF(308,425)),(New-Object System.Drawing.PointF(286,425))))

  $font = New-Object System.Drawing.Font('Segoe UI Black', 132, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $amber = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 194, 77))
  $fmt = New-Object System.Drawing.StringFormat; $fmt.Alignment = 'Center'; $fmt.LineAlignment = 'Center'
  $g.DrawString('K', $font, $amber, (New-Object System.Drawing.RectangleF(146, 222, 220, 190)), $fmt)

  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Draw-Logo 512 112 1.0 (Join-Path $OutDir 'logo-512.png')
Draw-Logo 192 112 1.0 (Join-Path $OutDir 'icon-192.png')
Draw-Logo 512 0 0.78 (Join-Path $OutDir 'maskable-512.png')
Draw-Logo 180 0 0.86 (Join-Path $OutDir 'apple-touch-icon.png')
Draw-Logo 48 112 1.0 (Join-Path $OutDir 'favicon-48.png')
Draw-Logo 32 112 1.0 (Join-Path $OutDir 'favicon-32.png')
Draw-Logo 16 112 1.0 (Join-Path $OutDir 'favicon-16.png')
Get-ChildItem $OutDir -Filter *.png | Select-Object Name, Length
