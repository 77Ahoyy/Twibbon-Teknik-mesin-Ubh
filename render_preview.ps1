Add-Type -AssemblyName System.Drawing

$twibbonPath = 'C:\Users\USER\.gemini\antigravity-ide\scratch\twibbon-app\assets\twibbon_transparent.png'
$studentPath = 'C:\Users\USER\.gemini\antigravity-ide\scratch\twibbon-app\assets\sample_student.jpg'
$outputPath = 'C:\Users\USER\.gemini\antigravity-ide\brain\a611e098-4a5b-4ab3-aba4-4a6558aba527\twibbon_preview_result.jpg'

$twibbon = [System.Drawing.Bitmap]::FromFile($twibbonPath)
$student = [System.Drawing.Bitmap]::FromFile($studentPath)

$w = $twibbon.Width
$h = $twibbon.Height

$composite = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($composite)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# Clear with white background
$g.Clear([System.Drawing.Color]::White)

# 1. Draw Student Photo centered inside the gear circle (573, 560, radius ~262, diameter ~524)
$cx = 573
$cy = 560
$drawSize = 560
$destRect = New-Object System.Drawing.Rectangle([int]($cx - $drawSize / 2), [int]($cy - $drawSize / 2), $drawSize, $drawSize)
$g.DrawImage($student, $destRect)

# 2. Draw Twibbon frame with transparent gear hole on top
$g.DrawImage($twibbon, 0, 0, $w, $h)

$composite.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Jpeg)

$g.Dispose()
$composite.Dispose()
$twibbon.Dispose()
$student.Dispose()

Write-Host "Clean Twibbon preview generated successfully at: $outputPath"
