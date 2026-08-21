Add-Type -AssemblyName System.Drawing

$msolver = [System.Drawing.Bitmap]::FromFile('C:\Users\USER\.gemini\antigravity-ide\scratch\twibbon-app\assets\logo_m_solver.jpg')
$w = $msolver.Width
$h = $msolver.Height

# Scan for black box borders
# The logo is a rectangle with thick black border:
# Top border: around Y=150
# Bottom border: around Y=590
# Left border: around X=200
# Right border: around X=520 (the screenshot had a grey bar at X=710)

$leftX = $null
$rightX = $null
$topY = $null
$bottomY = $null

# Scan horizontal center line Y=300 from left
for ($x = 50; $x -lt $w; $x++) {
    $c = $msolver.GetPixel($x, 300)
    if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
        $leftX = $x
        break
    }
}

# Scan from leftX + 10 rightwards to find the outer right black border of the rectangle (around X=500..550)
for ($x = $leftX + 200; $x -lt 650; $x++) {
    $c = $msolver.GetPixel($x, 300)
    $cNext = $msolver.GetPixel($x + 3, 300)
    # The right border is black followed immediately by pure white
    if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40 -and $cNext.R -gt 240 -and $cNext.G -gt 240 -and $cNext.B -gt 240) {
        $rightX = $x
    }
}

# Scan vertical line X = ($leftX + $rightX) / 2 from top
$midX = [int](($leftX + $rightX) / 2)
for ($y = 50; $y -lt $h; $y++) {
    $c = $msolver.GetPixel($midX, $y)
    if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40) {
        $topY = $y
        break
    }
}

for ($y = $topY + 200; $y -lt $h; $y++) {
    $c = $msolver.GetPixel($midX, $y)
    $cNext = $msolver.GetPixel($midX, $y + 3)
    if ($c.R -lt 40 -and $c.G -lt 40 -and $c.B -lt 40 -and $cNext.R -gt 240 -and $cNext.G -gt 240 -and $cNext.B -gt 240) {
        $bottomY = $y
    }
}

Write-Host "Exact M Solver Box: Left=$leftX, Right=$rightX, Top=$topY, Bottom=$bottomY"
Write-Host "Box Width: $($rightX - $leftX + 1), Box Height: $($bottomY - $topY + 1)"

# Crop exactly to this black rectangular border
$cropW = ($rightX - $leftX + 1)
$cropH = ($bottomY - $topY + 1)

$cleanM = New-Object System.Drawing.Bitmap($cropW, $cropH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($cleanM)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

$srcRect = New-Object System.Drawing.Rectangle($leftX, $topY, $cropW, $cropH)
$destRect = New-Object System.Drawing.Rectangle(0, 0, $cropW, $cropH)
$g.DrawImage($msolver, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

$cleanM.Save('C:\Users\USER\.gemini\antigravity-ide\scratch\twibbon-app\assets\logo_m_solver.png', [System.Drawing.Imaging.ImageFormat]::Png)

$g.Dispose()
$cleanM.Dispose()
$msolver.Dispose()

Write-Host "Clean M Solver PNG saved successfully!"
