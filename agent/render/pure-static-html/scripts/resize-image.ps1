# Creates the smaller versions of one JPEG or PNG image as described in IMAGES.md.
# Uses only what Windows brings along. Prints the created files, one per line: name, width, height.
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [Parameter(Mandatory = $true)][string]$Target
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$file = Get-Item -LiteralPath $Source
$ext = $file.Extension.ToLower()
if ($ext -notin '.jpg', '.jpeg', '.png') { throw "Not supported: $ext" }
$dir = (Get-Item -LiteralPath $Target).FullName
$image = [System.Drawing.Image]::FromFile($file.FullName)
try {
  # apply the orientation stored by cameras
  if ($image.PropertyIdList -contains 274) {
    $turn = @{ 2 = 'RotateNoneFlipX'; 3 = 'Rotate180FlipNone'; 4 = 'Rotate180FlipX'; 5 = 'Rotate90FlipX'; 6 = 'Rotate90FlipNone'; 7 = 'Rotate270FlipX'; 8 = 'Rotate270FlipNone' }
    $value = [int]$image.GetPropertyItem(274).Value[0]
    if ($turn.ContainsKey($value)) { $image.RotateFlip($turn[$value]) }
  }
  $widths = @(1200, 800, 480)
  $limit = $image.Width
  $last = $file.Length
  if ($image.Width -gt 1600) { $widths = @(1600) + $widths; $last = [long]::MaxValue }
  foreach ($width in $widths) {
    if ($width -ge $limit) { continue }
    $height = [int][Math]::Round($image.Height * $width / $image.Width)
    $small = New-Object System.Drawing.Bitmap($width, $height)
    $graphics = [System.Drawing.Graphics]::FromImage($small)
    $attributes = New-Object System.Drawing.Imaging.ImageAttributes
    try {
      $graphics.InterpolationMode = 'HighQualityBicubic'
      $graphics.PixelOffsetMode = 'HighQuality'
      $graphics.CompositingMode = 'SourceCopy'
      $attributes.SetWrapMode('TileFlipXY') # no light border
      $area = New-Object System.Drawing.Rectangle(0, 0, $width, $height)
      $graphics.DrawImage($image, $area, 0, 0, $image.Width, $image.Height, 'Pixel', $attributes)
      $path = Join-Path $dir ('{0}-{1}{2}' -f $file.BaseName, $width, $file.Extension)
      if ($ext -eq '.png') { $small.Save($path, [System.Drawing.Imaging.ImageFormat]::Png) }
      else {
        $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
        $options = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $options.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]82)
        $small.Save($path, $codec, $options)
      }
    } finally { $attributes.Dispose(); $graphics.Dispose(); $small.Dispose() }
    $length = (Get-Item -LiteralPath $path).Length
    if ($length -ge $last) { Remove-Item -LiteralPath $path } # not worth it
    else { $last = $length; '{0} {1} {2}' -f (Split-Path $path -Leaf), $width, $height }
  }
} finally { $image.Dispose() }
