# Creates the part of .htaccess described in ROUTING.md, without its marks. Changes nothing online.
# Windows PowerShell 5.1 or PowerShell 7
param(
  [Parameter(Mandatory = $true)][string]$Site,
  [Parameter(Mandatory = $true)][string]$Out
)
$ErrorActionPreference = 'Stop'
trap { "ERROR: $($_.Exception.Message)"; exit 1 }
$utf8 = New-Object System.Text.UTF8Encoding($false)
$namePattern = '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
function Read-Json([string]$path) { [IO.File]::ReadAllText($path, $utf8) | ConvertFrom-Json }

$siteDir = (Get-Item -LiteralPath $Site).FullName
$config = Read-Json (Join-Path $siteDir 'data/site.json')
$base = [Uri]$config.baseUrl
$url = $config.baseUrl.TrimEnd('/')
$prefix = $base.AbsolutePath.TrimEnd('/')
if ($url -notmatch '^https?://[A-Za-z0-9.-]+(:\d+)?(/[A-Za-z0-9._-]+)*$') { throw 'data/site.json: this baseUrl is not supported.' }
$asFile = $config.urlStyle -eq 'file'
$atRoot = if (-not $config.rootPage -or $config.rootPage -eq 'primary') { $config.defaultLanguage } # start page whose URL is /
$lines = @('# Written by NoCMS. Changes between these lines are lost.')

if ($config.routingSettings.mainAddress -ne $false -and $base.Scheme -eq 'https' -and $base.IsDefaultPort) {
  $bare = $base.Host -replace '^www\.', ''
  $other = if ($base.Host -eq $bare) { "www.$bare" } else { $bare }
  $lines += @(
    '<IfModule mod_rewrite.c>', 'RewriteEngine On',
    "RewriteCond %{HTTP_HOST} ^(www\.)?$([regex]::Escape($bare))`$ [NC]",
    'RewriteCond %{HTTPS} !=on', 'RewriteCond %{HTTP:X-Forwarded-Proto} !=https',
    'RewriteCond %{REQUEST_URI} !^/\.well-known/',
    "RewriteRule ^ https://$($base.Host)%{REQUEST_URI} [R=301,L]",
    "RewriteCond %{HTTP_HOST} ^$([regex]::Escape($other))`$ [NC]",
    'RewriteCond %{REQUEST_URI} !^/\.well-known/',
    "RewriteRule ^ https://$($base.Host)%{REQUEST_URI} [R=301,L]", '</IfModule>')
}

$count = 0
$redirects = Join-Path $siteDir 'data/redirects.json'
if (Test-Path -LiteralPath $redirects) {
  $rules = @(foreach ($entry in (Read-Json $redirects | ForEach-Object { $_ })) {
      if ($entry.from -notmatch $namePattern) { throw "data/redirects.json: address not supported: $($entry.from)" }
      $status = if ($null -eq $entry.status) { 301 } else { $entry.status }
      if ($status -notin 301, 302, 307, 308, 410) { throw "data/redirects.json: status not supported: $status for $($entry.from)" }
      $from = [regex]::Escape("$prefix/$($entry.from)")
      $source = if ($asFile -and $entry.from.Contains('/')) { "^$from\.html`$" } else { "^$from(/|/index\.html)?`$" }
      if ($status -eq 410) {
        if ($entry.to) { throw "data/redirects.json: status 410 must not have a new address: $($entry.from)" }
        "RedirectMatch 410 `"$source`""
      } else {
        if ($entry.to -notmatch $namePattern) { throw "data/redirects.json: address not supported: $($entry.to) for $($entry.from)" }
        $target = if ($atRoot -and $entry.to -ceq $atRoot) { "$url/" } elseif ($asFile -and $entry.to.Contains('/')) { "$url/$($entry.to).html" } else { "$url/$($entry.to)/" }
        "RedirectMatch $status `"$source`" `"$target`""
      }
    })
  $count = $rules.Count
  if ($count) { $lines += @('<IfModule mod_alias.c>') + $rules + '</IfModule>' }
}
[IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out), (($lines -join "`n") + "`n"), $utf8)
"Rules: $count"
