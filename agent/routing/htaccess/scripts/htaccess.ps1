# Creates the part of .htaccess described in ROUTING.md, without its marks. Changes nothing online.
# Windows PowerShell 5.1 or PowerShell 7
#   -Domain <host>   for a domain with pages of its own in www-domains/, instead of baseUrl
param(
  [Parameter(Mandatory = $true)][string]$Site,
  [Parameter(Mandatory = $true)][string]$Out,
  [string]$Domain
)
$ErrorActionPreference = 'Stop'
trap { "ERROR: $($_.Exception.Message)"; exit 1 }
$utf8 = New-Object System.Text.UTF8Encoding($false)
$namePattern = '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'
function Read-Json([string]$path) { [IO.File]::ReadAllText($path, $utf8) | ConvertFrom-Json }

$siteDir = (Get-Item -LiteralPath $Site).FullName
$config = Read-Json (Join-Path $siteDir 'data/site.json')
# Every language belongs to one domain, see domains.md
$others = @($config.domains | Where-Object { $_ })
foreach ($entry in $others) { if ($entry.url -notmatch '^https?://[A-Za-z0-9.-]+(:\d+)?$') { throw "data/site.json: this domain is not supported: $($entry.url)" } }
$websites = @($others | Where-Object { $_.use -eq 'website' })
$url = $config.baseUrl.TrimEnd('/')
if ($Domain) {
  $url = @($websites | Where-Object { ([Uri]$_.url).Authority -eq $Domain } | ForEach-Object { $_.url })[0]
  if (-not $url) { throw "data/site.json: there is no domain $Domain with pages of its own." }
}
$base = [Uri]$url
function Get-Home([string]$address) { # address and primary language of the domain a logical address belongs to
  $language = $address.Split('/')[0]
  foreach ($entry in $websites) { if (@($entry.languages) -ccontains $language) { return [pscustomobject]@{ Url = $entry.url; Primary = @($entry.languages)[0] } } }
  return [pscustomobject]@{ Url = $config.baseUrl.TrimEnd('/'); Primary = $config.defaultLanguage }
}
function Get-Url([string]$address) {
  $at = Get-Home $address
  if ($rootIsStart -and $address -ceq $at.Primary) { "$($at.Url)/" } elseif ($asFile -and $address.Contains('/')) { "$($at.Url)/$address.html" } else { "$($at.Url)/$address/" }
}
$prefix = $base.AbsolutePath.TrimEnd('/')
if ($url -notmatch '^https?://[A-Za-z0-9.-]+(:\d+)?(/[A-Za-z0-9._-]+)*$') { throw 'data/site.json: this baseUrl is not supported.' }
$asFile = $config.urlStyle -eq 'file'
$rootIsStart = -not $config.rootPage -or $config.rootPage -eq 'primary' # the URL of the start page of a domain is /
$lines = @('# Written by NoCMS. Changes between these lines are lost.')

# Addresses requested at a domain they do not belong to
function Add-Rule([string]$name, [string]$path, [string]$target) {
  $script:hostRules += @("RewriteCond %{HTTP_HOST} ^(www\.)?$([regex]::Escape(($name -replace '^www\.', '')))(:\d+)?`$ [NC]", 'RewriteCond %{REQUEST_URI} !^/\.well-known/', "RewriteCond %{REQUEST_URI} $path", "RewriteRule ^ $target [R=301,L]")
}
$hostRules = @()
$languages = @($config.languages.PSObject.Properties | ForEach-Object { $_.Name })
if (-not $Domain) {
  foreach ($entry in @($others | Where-Object { $_.use -eq 'redirect' })) {
    $name = ([Uri]$entry.url).Host
    $to = if ($entry.to) { $entry.to } else { $config.defaultLanguage }
    if ($to -notmatch $namePattern) { throw "data/site.json: address not supported: $to for $($entry.url)" }
    Add-Rule $name '^/$' (Get-Url $to)
    foreach ($language in $languages) { $there = (Get-Home $language).Url; if ($there -cne $url) { Add-Rule $name "^(/$language(/.*)?)`$" "$there%1" } }
    Add-Rule $name '^(/.*)$' "$url%1"
  }
}
foreach ($language in $languages) { $there = (Get-Home $language).Url; if ($there -cne $url) { Add-Rule $base.Host "^$([regex]::Escape($prefix))(/$language(/.*)?)`$" "$there%1" } }
if ($hostRules.Count) { $lines += @('<IfModule mod_rewrite.c>', 'RewriteEngine On') + $hostRules + '</IfModule>' }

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
      if ((Get-Home $entry.from).Url -cne $url) { continue } # in the file of the other domain
      $status = if ($null -eq $entry.status) { 301 } else { $entry.status }
      if ($status -notin 301, 302, 307, 308, 410) { throw "data/redirects.json: status not supported: $status for $($entry.from)" }
      $from = [regex]::Escape("$prefix/$($entry.from)")
      $source = if ($asFile -and $entry.from.Contains('/')) { "^$from\.html`$" } else { "^$from(/|/index\.html)?`$" }
      if ($status -eq 410) {
        if ($entry.to) { throw "data/redirects.json: status 410 must not have a new address: $($entry.from)" }
        "RedirectMatch 410 `"$source`""
      } else {
        if ($entry.to -notmatch $namePattern) { throw "data/redirects.json: address not supported: $($entry.to) for $($entry.from)" }
        $target = Get-Url $entry.to
        "RedirectMatch $status `"$source`" `"$target`""
      }
    })
  $count = $rules.Count
  if ($count) { $lines += @('<IfModule mod_alias.c>') + $rules + '</IfModule>' }
}
[IO.File]::WriteAllText($ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out), (($lines -join "`n") + "`n"), $utf8)
"Rules: $count"
