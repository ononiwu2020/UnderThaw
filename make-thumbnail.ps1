Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$bitmap = [System.Drawing.Bitmap]::new(1024,1024)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
function Get-ArtColor([string]$hex) {
    return [System.Drawing.ColorTranslator]::FromHtml($hex)
}
function Draw-ArtPolygon([string]$color, [int[]]$coordinates) {
    $points = [System.Drawing.Point[]]::new($coordinates.Length / 2)
    for ($index = 0; $index -lt $points.Length; $index++) {
        $points[$index] = [System.Drawing.Point]::new($coordinates[$index*2], $coordinates[$index*2+1])
    }
    $brush = [System.Drawing.SolidBrush]::new((Get-ArtColor $color))
    $graphics.FillPolygon($brush, $points)
    $brush.Dispose()
}
function Draw-ArtEllipse([string]$color, [int]$x, [int]$y, [int]$width, [int]$height) {
    $brush = [System.Drawing.SolidBrush]::new((Get-ArtColor $color))
    $graphics.FillEllipse($brush,$x,$y,$width,$height)
    $brush.Dispose()
}
$sky = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
    [System.Drawing.Rectangle]::new(0,0,1024,1024),
    (Get-ArtColor '#102641'), (Get-ArtColor '#72c9e4'),
    [System.Drawing.Drawing2D.LinearGradientMode]::Vertical)
$graphics.FillRectangle($sky,0,0,1024,1024)
$sky.Dispose()
Draw-ArtEllipse '#c5f3ff' 710 102 132 132
Draw-ArtPolygon '#305a7a' @(0,460,0,310,120,210,240,344,390,188,565,380,690,258,840,369,960,224,1024,287,1024,520)
Draw-ArtPolygon '#8ebcd0' @(120,210,240,344,159,305,131,267,91,290)
Draw-ArtPolygon '#b5d9e6' @(390,188,565,380,442,302,398,249,331,271)
Draw-ArtPolygon '#90bdd2' @(960,224,1024,287,1024,318,976,269,918,300)
Draw-ArtPolygon '#e1f5fa' @(0,426,160,394,319,437,474,402,635,439,829,385,1024,419,1024,1024,0,1024)
Draw-ArtPolygon '#a2d4e4' @(0,560,188,485,372,517,580,478,801,464,1024,498,1024,584,818,533,597,554,369,586,161,562,0,626)
Draw-ArtPolygon '#6ba5bb' @(0,835,169,721,374,666,571,623,729,598,1024,581,1024,638,751,658,535,723,337,804,126,935,0,996)
Draw-ArtPolygon '#b8deeb' @(0,895,206,753,388,701,543,681,366,766,210,855,0,1018)
Draw-ArtPolygon '#18394e' @(211,707,410,574,721,586,836,681,681,799,374,831,225,777)
Draw-ArtPolygon '#101e30' @(236,726,383,657,658,650,740,710,671,785,381,819,258,774)
Draw-ArtPolygon '#37566a' @(277,741,398,689,646,679,699,713,647,758,390,787)
foreach ($position in 0..4) {
    Draw-ArtEllipse '#152d3e' (300 + $position*65) (731 - $position*6) 49 38
    Draw-ArtEllipse '#7995a3' (311 + $position*65) (740 - $position*6) 23 17
}
Draw-ArtPolygon '#e26a21' @(225,650,366,547,654,519,782,595,678,697,382,739,241,703)
Draw-ArtPolygon '#ffb52e' @(225,650,366,547,654,519,782,595,640,630,381,673)
Draw-ArtPolygon '#b54a1d' @(381,673,640,630,782,595,678,697,382,739)
Draw-ArtPolygon '#f58a23' @(349,552,421,441,605,420,692,523,636,581,411,602)
Draw-ArtPolygon '#ffcb48' @(349,552,421,441,605,420,641,452,450,479,403,559)
Draw-ArtPolygon '#16394c' @(433,487,462,455,589,443,632,490,597,523,410,545)
Draw-ArtPolygon '#49b7d3' @(443,488,471,463,577,453,603,482,572,501,423,521)
Draw-ArtPolygon '#a7e4ec' @(452,487,475,466,526,461,483,509,432,516)
Draw-ArtPolygon '#263c50' @(665,629,794,602,837,644,751,702,668,687)
Draw-ArtPolygon '#f8a421' @(738,641,859,586,936,656,815,752,730,727)
Draw-ArtPolygon '#ffd15a' @(738,641,859,586,889,615,782,673)
Draw-ArtPolygon '#c6581d' @(782,673,889,615,936,656,815,752)
Draw-ArtPolygon '#fff0ab' @(642,563,663,551,681,572,655,583)
Draw-ArtPolygon '#fff0ab' @(678,589,697,576,716,593,694,606)
$random = [System.Random]::new(42)
for ($index = 0; $index -lt 160; $index++) {
    $x = $random.Next(0,1024)
    $y = $random.Next(35,990)
    $size = $random.Next(2,8)
    Draw-ArtEllipse '#e8faff' $x $y $size $size
}
$font = [System.Drawing.Font]::new('Arial',95,[System.Drawing.FontStyle]::Bold,[System.Drawing.GraphicsUnit]::Pixel)
$format = [System.Drawing.StringFormat]::new()
$format.Alignment = [System.Drawing.StringAlignment]::Center
$shadow = [System.Drawing.SolidBrush]::new((Get-ArtColor '#102b43'))
$white = [System.Drawing.SolidBrush]::new((Get-ArtColor '#f1fbff'))
$graphics.DrawString('UNDERTHAW',$font,$shadow,[System.Drawing.RectangleF]::new(0,831,1024,120),$format)
$graphics.DrawString('UNDERTHAW',$font,$white,[System.Drawing.RectangleF]::new(0,824,1024,120),$format)
New-Item -ItemType Directory -Force -Path 'public' | Out-Null
$small = [System.Drawing.Bitmap]::new(512,512)
$resize = [System.Drawing.Graphics]::FromImage($small)
$resize.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$resize.DrawImage($bitmap,0,0,512,512)
$small.Save((Join-Path (Get-Location) 'public/thumbnail.jpg'),[System.Drawing.Imaging.ImageFormat]::Jpeg)
$resize.Dispose()
$small.Dispose()
$graphics.Dispose()
$bitmap.Dispose()
