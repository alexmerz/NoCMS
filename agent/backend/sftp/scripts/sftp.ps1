# Brings www-public/ to a server over SFTP as described in BACKEND.md.
# Windows PowerShell 5.1 or PowerShell 7, and the program sftp of OpenSSH.
#   -Action Plan     changes nothing on the server, shows what an upload would do and prints a plan id
#   -Action Upload   does what the plan with this id says. Overwrites only with -Overwrite, deletes only with -Delete
#   -Undo <backup>   for both actions: the target is the state before that upload instead of www-public/
#   -Domain <host>   for both actions: a domain with pages of its own, from www-domains/<host>/
#   -PartOf <file>   for both actions: changes the part between the marks of NoCMS in this file on the server as well, to the
#                    content of the local file -PartFrom, or removes it with -RemovePart
param(
  [Parameter(Mandatory = $true)][ValidateSet('Plan', 'Upload')][string]$Action,
  [Parameter(Mandatory = $true)][string]$Site,
  [string]$PlanId,
  [switch]$Overwrite,
  [switch]$Delete,
  [string[]]$Skip,
  [string]$Undo,
  [string]$Domain,
  [string]$PartOf,
  [string]$PartFrom,
  [switch]$RemovePart
)
$ErrorActionPreference = 'Stop'
trap { "ERROR: $($_.Exception.Message)"; exit 1 }
$utf8 = New-Object System.Text.UTF8Encoding($false)
$bytewise = [System.Text.Encoding]::GetEncoding(28591) # keeps every byte of a file of the user
$ordinal = [StringComparer]::Ordinal # names on the server can differ only in case
$namePattern = '^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$'

function New-Map { return , (New-Object 'System.Collections.Generic.Dictionary[string,object]' $ordinal) }
function New-Set { return , (New-Object 'System.Collections.Generic.HashSet[string]' $ordinal) }
function Get-Sorted($items) { $list = [string[]]@($items | Where-Object { $_ }); [Array]::Sort($list, $ordinal); return $list }
function Read-Json([string]$path) { [IO.File]::ReadAllText($path, $utf8) | ConvertFrom-Json }
function Write-Json([string]$path, $value) {
  # first next to it, so that an interruption never leaves half a file
  [IO.File]::WriteAllText("$path.new", (ConvertTo-Json $value -Depth 6), $utf8)
  Move-Item -LiteralPath "$path.new" -Destination $path -Force
}
function Get-Hash([string]$path) { (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLower() }
function Get-Parent([string]$path) { $i = $path.LastIndexOf('/'); if ($i -lt 0) { '' } else { $path.Substring(0, $i) } }
function Get-Name([string]$path) { $path.Substring($path.LastIndexOf('/') + 1) }
function Get-Depth([string]$path) { if ($path) { $path.Split('/').Count } else { 0 } }
function Join-Remote([string]$dir, [string]$name) { if ($dir) { "$dir/$name" } else { $name } }

# --- Settings -------------------------------------------------------------------------------------

$siteDir = (Get-Item -LiteralPath $Site).FullName
$config = Read-Json (Join-Path $siteDir 'data/site.json')
$settings = $config.backendSettings
if (-not $settings -or -not $settings.host -or -not $settings.path) { throw 'backendSettings in data/site.json needs at least "host" and "path".' }
$sourceName = 'www-public'
$domainNames = @($settings.domains.PSObject.Properties | Where-Object { $_ } | ForEach-Object { $_.Name })
if ($Domain) {
  # the settings of the domain, everything else as for baseUrl
  if ($domainNames -notcontains $Domain) { throw "backendSettings: `"domains`" has no settings for $Domain." }
  if (-not @($config.domains | Where-Object { $_.use -eq 'website' -and ([Uri]$_.url).Authority -eq $Domain }).Count) { throw "data/site.json: $Domain is not a domain with pages of its own." }
  if ($Domain -notmatch '^[A-Za-z0-9.-]+$') { throw 'The name of the domain is not supported.' }
  $own = $settings.domains.$Domain
  if (-not $own.path) { throw "backendSettings: `"path`" of $Domain is missing." }
  $sameServer = -not $own.host -or $own.host -eq $settings.host
  if ($sameServer -and ([string]$own.path).TrimEnd('/') -ceq ([string]$settings.path).TrimEnd('/')) { throw "backendSettings: $Domain must have a directory of its own." }
  $sourceName = "www-domains/$Domain"
  foreach ($property in $own.PSObject.Properties) { $settings | Add-Member -NotePropertyName $property.Name -NotePropertyValue $property.Value -Force }
}
$hostName = [string]$settings.host
$remotePath = [string]$settings.path
if ($hostName -notmatch '^[A-Za-z0-9][A-Za-z0-9._-]*$') { throw 'backendSettings: "host" is not a valid host name.' }
if ($settings.user -and $settings.user -notmatch '^[A-Za-z0-9_][A-Za-z0-9._@-]*$') { throw 'backendSettings: "user" contains characters that are not supported.' }
if ($remotePath -notmatch '^[A-Za-z0-9._/ -]+$' -or $remotePath -match '^/+$' -or $remotePath -match '^-' -or $remotePath -match '(^|/)\.\.(/|$)') {
  throw 'backendSettings: "path" must be a directory, not the top level of the server, without "..".'
}

function Resolve-Local([string]$path) {
  if ($path.StartsWith('~')) { $path = $HOME + $path.Substring(1) }
  if ($path.Contains('"')) { throw 'backendSettings: a path must not contain quotation marks.' }
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw 'backendSettings: the file named in "identityFile" or "sshConfig" does not exist.' }
  return (Get-Item -LiteralPath $path).FullName
}
$sftpArguments = @('-b', 'batch.txt', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15')
if ($settings.sshConfig) { $sftpArguments += @('-F', ('"' + (Resolve-Local $settings.sshConfig) + '"')) }
if ($settings.port) { $sftpArguments += @('-P', [string][int]$settings.port) }
if ($settings.identityFile) { $sftpArguments += @('-i', ('"' + (Resolve-Local $settings.identityFile) + '"')) }
$sftpArguments += $(if ($settings.user) { "$($settings.user)@$hostName" } else { $hostName })

# On Windows, prefer the program that reaches the ssh-agent of Windows
$program = $null
if ($env:SystemRoot) { $program = Join-Path $env:SystemRoot 'System32\OpenSSH\sftp.exe' }
if (-not $program -or -not (Test-Path -LiteralPath $program)) {
  $found = Get-Command sftp -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $found) { throw 'The program sftp of OpenSSH was not found.' }
  $program = $found.Source
}

# --- Server ---------------------------------------------------------------------------------------

# All local files have plain numbers as names in here. So no local path ever gets into a command.
$work = Join-Path ([IO.Path]::GetTempPath()) ('nocms-' + [guid]::NewGuid().ToString('N'))
$script:number = 0
function New-WorkName { $script:number++; return 'f{0:d6}' -f $script:number }

function Invoke-Sftp([string[]]$commands) {
  [IO.File]::WriteAllText((Join-Path $work 'batch.txt'), (($commands -join "`n") + "`n"), $utf8)
  $start = New-Object System.Diagnostics.ProcessStartInfo
  $start.FileName = $program
  $start.Arguments = $sftpArguments -join ' '
  $start.WorkingDirectory = $work
  $start.UseShellExecute = $false
  $start.CreateNoWindow = $true
  $start.RedirectStandardInput = $true
  $start.RedirectStandardOutput = $true
  $start.RedirectStandardError = $true
  $process = [System.Diagnostics.Process]::Start($start)
  $process.StandardInput.Close()
  $output = $process.StandardOutput.ReadToEndAsync()
  $errors = $process.StandardError.ReadToEndAsync()
  $process.WaitForExit()
  if ($process.ExitCode -ne 0) { throw "sftp stopped with an error:`n$($errors.Result.Trim())" }
  return , @($output.Result -split "`r?`n")
}

function Read-Directories([string[]]$absolute) {
  $commands = foreach ($dir in $absolute) { "cd `"$dir`""; 'pwd'; 'ls -lan' }
  $result = New-Object System.Collections.ArrayList
  $current = $null
  foreach ($line in (Invoke-Sftp $commands)) {
    if ($line -match '^Remote working directory: (.*)$') {
      $current = [pscustomobject]@{ Path = $Matches[1]; Entries = (New-Map) }
      [void]$result.Add($current)
    } elseif ($line -eq '' -or $line.StartsWith('sftp> ')) { continue }
    elseif ($current -and $line -match '^(\S)\S+\s+\S+\s+\S+\s+\S+\s+\d+\s+\S+\s+\d+\s+[\d:]+\s(.+)$') {
      if ($Matches[2] -ne '.' -and $Matches[2] -ne '..') { $current.Entries[$Matches[2]] = $Matches[1] }
    } else { throw "The list of files on the server could not be read: $line" }
  }
  if ($result.Count -ne $absolute.Count) { throw 'The list of files on the server is incomplete.' }
  return , $result
}

# Reads what is on the server for these files and directories. Files are downloaded, because only their content shows reliably whether they
# are the same. Anything unclear is an error and never counts as "does not exist".
function Get-RemoteState($paths, $directories) {
  $wanted = New-Set
  [void]$wanted.Add('')
  foreach ($path in $paths) { $dir = Get-Parent $path; while ($dir) { [void]$wanted.Add($dir); $dir = Get-Parent $dir } }
  foreach ($path in $directories) { $dir = $path; while ($dir) { [void]$wanted.Add($dir); $dir = Get-Parent $dir } }
  $listing = New-Map
  $top = Read-Directories @($remotePath)
  $root = $top[0].Path.TrimEnd('/')
  if (-not $root -and $remotePath -ne '.') { throw 'The directory in "path" is the top level of the server.' }
  $listing[''] = $top[0].Entries
  for ($depth = 1; ; $depth++) {
    $level = @(Get-Sorted ($wanted | Where-Object { (Get-Depth $_) -eq $depth }))
    if (-not $level.Count) { break }
    $existing = @(foreach ($dir in $level) {
        $parent = Get-Parent $dir
        $name = Get-Name $dir
        if (-not $listing.ContainsKey($parent) -or -not $listing[$parent].ContainsKey($name)) { continue }
        if ($listing[$parent][$name] -ne 'd') { throw "On the server, $dir is a file or a link, but a directory is needed." }
        $dir
      })
    if (-not $existing.Count) { break }
    $lists = Read-Directories @($existing | ForEach-Object { "$root/$_" })
    for ($i = 0; $i -lt $existing.Count; $i++) { $listing[$existing[$i]] = $lists[$i].Entries }
  }
  $files = New-Map
  $commands = @("cd `"$root/`"")
  foreach ($path in $paths) {
    $parent = Get-Parent $path
    $name = Get-Name $path
    if (-not $listing.ContainsKey($parent) -or -not $listing[$parent].ContainsKey($name)) { continue }
    if ($listing[$parent][$name] -ne '-') { throw "On the server, $path is a directory or a link, but a file is needed." }
    $local = New-WorkName
    $files[$path] = [pscustomobject]@{ Local = (Join-Path $work $local); Hash = '' }
    $commands += "get `"$path`" $local"
  }
  if ($files.Count) { [void](Invoke-Sftp $commands) }
  foreach ($path in $files.Keys) { $files[$path].Hash = Get-Hash $files[$path].Local }
  return [pscustomobject]@{ Root = $root; Listing = $listing; Files = $files }
}

# --- Part of a file on the server ------------------------------------------------------------------

$partMarks = '# BEGIN NoCMS', '# END NoCMS'
$newPart = $null # lines of the new part, or empty to remove it
if ($PartOf) {
  if ($Undo) { throw '-PartOf does not go together with -Undo.' }
  if ($PartOf -notmatch $namePattern -or $PartOf -match '(^|/)\.\.?(/|$)') { throw '-PartOf must be the path of a file below "path".' }
  if ([bool]$PartFrom -eq [bool]$RemovePart) { throw '-PartOf needs either -PartFrom or -RemovePart.' }
  if ($PartFrom) {
    $newPart = [IO.File]::ReadAllText((Get-Item -LiteralPath $PartFrom).FullName, $bytewise) -replace "`r`n", "`n"
    if ($newPart -match '(?m)^# (BEGIN|END) NoCMS') { throw 'The file in -PartFrom must not contain the marks of NoCMS.' }
    if (-not $newPart.Trim()) { throw 'The file in -PartFrom is empty. Use -RemovePart to remove the part.' }
  }
} elseif ($PartFrom -or $RemovePart) { throw '-PartFrom and -RemovePart need -PartOf.' }

function Test-Part([string]$file) { return [IO.File]::ReadAllText($file, $bytewise) -match '(?m)^# BEGIN NoCMS\r?$' }

# Changes only the part between the two marks and keeps everything else in the file
function Merge-Part([string]$existing, [string]$part) {
  $newline = if ($existing.Contains("`r`n")) { "`r`n" } else { "`n" }
  $starts = [regex]::Matches($existing, '(?m)^# BEGIN NoCMS\r?$').Count
  $rest = [regex]::Replace($existing, '(?ms)^# BEGIN NoCMS\r?\n.*?^# END NoCMS(\r?\n|\z)', '')
  if ($starts -gt 1 -or $rest -match '(?m)^# (BEGIN|END) NoCMS') { throw "The marks of NoCMS in $PartOf on the server are damaged. Repair them by hand." }
  if (-not $part) { return $rest }
  return ((@($partMarks[0]) + $part.TrimEnd("`n").Split("`n") + $partMarks[1]) -join $newline) + $newline + $rest
}

# --- Memory ---------------------------------------------------------------------------------------

# The user chooses the place. It must hold nothing else, and must never be uploaded or recorded with the content
if (-not $settings.storage) { throw 'backendSettings needs "storage", the directory on this computer for records and backups. Ask the user for the place, "deploy/sftp" is only a suggestion.' }
$deployDir = [string]$settings.storage
if ($deployDir.StartsWith('~')) { $deployDir = $HOME + $deployDir.Substring(1) }
if (-not [IO.Path]::IsPathRooted($deployDir)) { $deployDir = Join-Path $siteDir $deployDir }
$deployDir = [IO.Path]::GetFullPath($deployDir).TrimEnd('\', '/')
$separator = [IO.Path]::DirectorySeparatorChar
$storageDir = $deployDir
if ($Domain) { $deployDir = Join-Path $deployDir $Domain }
if ("$siteDir$separator".StartsWith("$storageDir$separator", [StringComparison]::OrdinalIgnoreCase)) { throw 'backendSettings: "storage" must be a directory of its own, not the one of the website or one above it.' }
foreach ($name in 'www-public', 'www-domains', 'data', 'design', 'config', 'history', 'reports', '.git') {
  if ("$deployDir$separator".StartsWith((Join-Path $siteDir $name) + $separator, [StringComparison]::OrdinalIgnoreCase)) { throw "backendSettings: `"storage`" must not be in $name/." }
}
if (Test-Path -LiteralPath $deployDir) {
  $others = @(Get-ChildItem -LiteralPath $deployDir -Force | Where-Object { $_.Name -ne '.gitignore' -and $_.Name -ne 'sftp-backup' -and $_.Name -notmatch '\.json$' -and $domainNames -notcontains $_.Name })
  if ($others.Count) { throw 'backendSettings: the directory in "storage" contains other files. Choose an empty or a new one.' }
}
$memoryFile = Join-Path $deployDir 'sftp.json'
$backupRoot = Join-Path $deployDir 'sftp-backup'
$known = New-Map   # path -> hash of the files that belong to this website
$ownDirs = New-Set # directories this module created
$partFiles = New-Set # files on the server with a part of NoCMS. They are not files of this website, because the rest can be from the user
$notes = @("Records and backups on this computer: $deployDir")
$above = $deployDir
while ($above -and -not (Test-Path -LiteralPath (Join-Path $above '.git'))) { $above = Split-Path $above -Parent }
if ($above) {
  $ignoreFile = Join-Path $deployDir '.gitignore'
  if ((Test-Path -LiteralPath $ignoreFile) -and @(Get-Content -LiteralPath $ignoreFile) -cnotcontains '*') { $notes += 'WARNING: This directory is in a Git repository, and its .gitignore does not exclude everything. Backups could be committed.' }
  else { $notes += 'This directory is in a Git repository. A .gitignore in it keeps records and backups out.' }
}
$foreignMemory = $false
if (Test-Path -LiteralPath $memoryFile) {
  $memory = Read-Json $memoryFile
  if ($memory.host -eq $hostName -and $memory.path -ceq $remotePath) {
    foreach ($file in @($memory.files)) { if ($file) { $known[$file.path] = $file.hash } }
    foreach ($dir in @($memory.directories)) { if ($dir) { [void]$ownDirs.Add($dir) } }
    foreach ($path in @($memory.parts)) { if ($path) { [void]$partFiles.Add($path) } }
    # up to 0.3.1, a .htaccess with a part was in the list of the files
    if ($null -eq $memory.parts -and $known.Remove('.htaccess')) { [void]$partFiles.Add('.htaccess') }
  } else { $foreignMemory = $true; $notes += 'sftp.json belongs to another target. Files from earlier uploads are not known here and will not be removed.' }
} else { $notes += 'First upload, or sftp.json is missing. Files from earlier uploads are not known and will not be removed.' }

# --- Wanted state ---------------------------------------------------------------------------------

function Get-Wanted {
  $files = New-Map
  $removable = New-Map # path -> hash it should have on the server
  $backup = $null
  if ($Undo) {
    if ($Undo -notmatch '^\d{8}T\d{6}Z$') { throw 'The name of the backup is not valid.' }
    $dir = Join-Path $backupRoot $Undo
    $backup = Read-Json (Join-Path $dir 'backup.json')
    if ($backup.host -ne $hostName -or $backup.path -cne $remotePath) { throw 'This backup belongs to another target.' }
    foreach ($file in @($backup.files)) {
      if (-not $file) { continue }
      if ($file.path -notmatch $namePattern) { throw "The backup is damaged: $($file.path)" }
      if ($file.copy) {
        if ($file.copy -notmatch '^f\d{6}$') { throw 'The backup is damaged.' }
        $local = Join-Path $dir $file.copy
        if ((Get-Hash $local) -ne $file.before) { throw "The backup of $($file.path) is damaged." }
        $files[$file.path] = $local
      } else { $removable[$file.path] = $file.after }
    }
  } else {
    $source = (Get-Item -LiteralPath (Join-Path $siteDir $sourceName)).FullName
    $spelling = New-Map
    foreach ($item in (Get-ChildItem -LiteralPath $source -Recurse -Force)) {
      if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "$sourceName/ contains a link: $($item.Name)" }
      if ($item.PSIsContainer -or $item.Name -in '.DS_Store', 'Thumbs.db', 'desktop.ini') { continue }
      $path = $item.FullName.Substring($source.Length + 1).Replace('\', '/')
      if ($path -notmatch $namePattern -or $path -match '(^|/)\.\.?(/|$)') { throw "File name not supported, use letters, digits, '.', '-' and '_': $path" }
      if ($path -eq $PartOf -or $partFiles.Contains($path)) { throw "$sourceName/ contains $path, but on the server only a part of this file belongs to NoCMS, see BACKEND.md." }
      if ($spelling.ContainsKey($path.ToLowerInvariant())) { throw "Two files differ only in case: $path" }
      $spelling[$path.ToLowerInvariant()] = $true
      $files[$path] = $item.FullName
    }
    if (-not $files.ContainsKey('index.html')) { throw "$sourceName/ has no index.html. Generate the website first." }
    foreach ($path in $known.Keys) { if (-not $files.ContainsKey($path)) { $removable[$path] = $known[$path] } }
  }
  return [pscustomobject]@{ Files = $files; Removable = $removable; Backup = $backup }
}

function Get-RemovableDirectories($state, $deleted, $needed) {
  $gone = New-Set
  foreach ($path in $deleted) { [void]$gone.Add($path) }
  $result = @()
  foreach ($dir in ((Get-Sorted $ownDirs) | Sort-Object { - (Get-Depth $_) })) {
    if (-not $state.Listing.ContainsKey($dir)) { continue }
    if (@($needed | Where-Object { $_.StartsWith("$dir/", [StringComparison]::Ordinal) }).Count) { continue }
    if (@($state.Listing[$dir].Keys | Where-Object { -not $gone.Contains((Join-Remote $dir $_)) }).Count) { continue }
    [void]$gone.Add($dir)
    $result += $dir
  }
  return , $result
}

function Get-Plan($wanted) {
  $paths = New-Set
  foreach ($path in $wanted.Files.Keys) { [void]$paths.Add($path) }
  foreach ($path in $wanted.Removable.Keys) { [void]$paths.Add($path) }
  if ($PartOf) { [void]$paths.Add($PartOf) }
  foreach ($path in $partFiles) { [void]$paths.Add($path) }
  $state = Get-RemoteState (Get-Sorted $paths) $ownDirs
  if ($PartOf) {
    $existing = ''
    if ($state.Files.ContainsKey($PartOf)) { $existing = [IO.File]::ReadAllText($state.Files[$PartOf].Local, $bytewise) }
    $merged = Merge-Part $existing $newPart
    if ($newPart -or $merged -cne $existing) {
      $local = Join-Path $work (New-WorkName)
      [IO.File]::WriteAllText($local, $merged, $bytewise)
      $wanted.Files[$PartOf] = $local
    }
  }
  if (-not $Undo) {
    foreach ($path in $partFiles) {
      if ($path -cne $PartOf -and $state.Files.ContainsKey($path) -and (Test-Part $state.Files[$path].Local)) { $script:notes += "The part of NoCMS in $path on the server is not in this plan and stays as it is." }
    }
  }
  $items = New-Object System.Collections.ArrayList
  foreach ($path in (Get-Sorted $wanted.Files.Keys)) {
    $hash = Get-Hash $wanted.Files[$path]
    $remote = if ($state.Files.ContainsKey($path)) { $state.Files[$path].Hash } else { $null }
    $kind = if (-not $remote) { 'new' } elseif ($remote -eq $hash) { 'same' } else { 'overwrite' }
    $note = ''
    if ($kind -eq 'overwrite') {
      if (-not $known.ContainsKey($path)) { $note = 'NOT FROM THIS WEBSITE' } elseif ($known[$path] -ne $remote) { $note = 'CHANGED ON THE SERVER SINCE THE LAST UPLOAD' }
      if ($PartOf -and $path -ceq $PartOf) { $note = 'only the part between the marks of NoCMS changes, the rest stays' }
    }
    [void]$items.Add([pscustomobject]@{ Kind = $kind; Path = $path; Hash = $hash; Remote = $remote; Local = $wanted.Files[$path]; Note = $note })
  }
  foreach ($path in (Get-Sorted $wanted.Removable.Keys)) {
    if (-not $state.Files.ContainsKey($path)) { continue }
    $remote = $state.Files[$path].Hash
    $note = if ($remote -ne $wanted.Removable[$path]) { 'CHANGED ON THE SERVER SINCE THE LAST UPLOAD' } else { '' }
    [void]$items.Add([pscustomobject]@{ Kind = 'delete'; Path = $path; Hash = $null; Remote = $remote; Local = $null; Note = $note })
  }
  $missing = @($paths | Where-Object { -not $state.Files.ContainsKey($_) })
  $directories = Get-RemovableDirectories $state @($items | Where-Object { $_.Kind -eq 'delete' } | ForEach-Object { $_.Path }) @($wanted.Files.Keys)
  $text = @($hostName, [string]$settings.port, [string]$settings.user, $remotePath, $state.Root, $Undo) + @($items | ForEach-Object { "$($_.Kind)|$($_.Path)|$($_.Hash)|$($_.Remote)" }) + @($directories)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $id = ([BitConverter]::ToString($sha.ComputeHash($utf8.GetBytes($text -join "`n"))) -replace '-', '').Substring(0, 16).ToLower()
  return [pscustomobject]@{ Id = $id; Items = $items; Directories = $directories; Missing = $missing; State = $state; Wanted = $wanted }
}

function Show-Plan($plan) {
  "Target: $hostName, $($plan.State.Root)"
  if ($Undo) { "Undo of the upload $Undo" }
  foreach ($note in $notes) { "Note: $note" }
  foreach ($group in @(@('new', 'New'), @('overwrite', 'OVERWRITE'), @('delete', 'DELETE'))) {
    $entries = @($plan.Items | Where-Object { $_.Kind -eq $group[0] })
    "$($group[1]): $($entries.Count)"
    foreach ($entry in $entries) { "  $($entry.Path)" + $(if ($entry.Note) { "  [$($entry.Note)]" }) }
  }
  if ($plan.Directories.Count) { "DELETE, directories that are empty then: $($plan.Directories.Count)"; foreach ($dir in $plan.Directories) { "  $dir/" } }
  "Unchanged: $(@($plan.Items | Where-Object { $_.Kind -eq 'same' }).Count)"
  "Plan: $($plan.Id)"
}

# --- Upload ---------------------------------------------------------------------------------------

function Invoke-Upload($plan) {
  $skipped = New-Set
  foreach ($path in $Skip) { foreach ($part in $path.Split(',')) { if ($part.Trim()) { [void]$skipped.Add($part.Trim()) } } }
  foreach ($path in $skipped) { if (-not @($plan.Items | Where-Object { $_.Path -ceq $path }).Count) { throw "-Skip: not in the plan: $path" } }
  $do = @($plan.Items | Where-Object {
      -not $skipped.Contains($_.Path) -and ($_.Kind -eq 'new' -or ($_.Kind -eq 'overwrite' -and $Overwrite) -or ($_.Kind -eq 'delete' -and $Delete)) })
  $left = @($plan.Items | Where-Object { $_.Kind -ne 'same' -and $do -notcontains $_ })
  # pages after the files they refer to, and the part of a file last, because its rules can lead to new pages
  $write = @($do | Where-Object { $_.Kind -ne 'delete' } | Sort-Object { if ($PartOf -and $_.Path -ceq $PartOf) { 2 } elseif ($_.Path -match '\.(html|xml|txt)$') { 1 } else { 0 } }, { $_.Path })
  $remove = @($do | Where-Object { $_.Kind -eq 'delete' })
  $removeDirs = @()
  if ($Delete) { $removeDirs = Get-RemovableDirectories $plan.State @($remove | ForEach-Object { $_.Path }) @($plan.Wanted.Files.Keys) }

  # someone else deleted these files on the server. If remembered, a later file of the user with the same name would count as one of this website
  foreach ($path in $plan.Missing) { [void]$known.Remove($path); [void]$partFiles.Remove($path) }

  [void][IO.Directory]::CreateDirectory($deployDir)
  $ignore = Join-Path $deployDir '.gitignore'
  if (-not (Test-Path -LiteralPath $ignore)) { [IO.File]::WriteAllText($ignore, "*`n", $utf8) }

  $failure = $null
  $stamp = $null
  if ($do.Count -or $removeDirs.Count) {
    # copy of everything that is about to be replaced or removed, before the first change on the server
    $stamp = [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmss'Z'")
    $backupDir = Join-Path $backupRoot $stamp
    if (Test-Path -LiteralPath $backupDir) { throw 'There is already a backup from this second. Try again.' }
    [void][IO.Directory]::CreateDirectory($backupDir)
    $count = 0
    $saved = @(foreach ($item in $do) {
        $copy = $null
        if ($item.Remote) {
          $count++
          $copy = 'f{0:d6}' -f $count
          [IO.File]::Copy($plan.State.Files[$item.Path].Local, (Join-Path $backupDir $copy))
        }
        $was = if ($known.ContainsKey($item.Path)) { $known[$item.Path] } else { $null }
        [pscustomobject]@{ path = $item.Path; before = $item.Remote; after = $item.Hash; copy = $copy; known = $was }
      })
    Write-Json (Join-Path $backupDir 'backup.json') ([pscustomobject]@{ host = $hostName; path = $remotePath; files = $saved })

    $commands = @("cd `"$($plan.State.Root)/`"")
    $made = New-Set
    foreach ($item in $write) {
      $chain = @()
      $dir = Get-Parent $item.Path
      while ($dir) { $chain = @($dir) + $chain; $dir = Get-Parent $dir }
      foreach ($dir in $chain) {
        if ($plan.State.Listing.ContainsKey($dir) -or -not $made.Add($dir)) { continue }
        $commands += @("mkdir `"$dir`"", "-chmod 755 `"$dir`"")
      }
    }
    $token = [guid]::NewGuid().ToString('N').Substring(0, 12)
    foreach ($item in $write) {
      $local = New-WorkName
      [IO.File]::Copy($item.Local, (Join-Path $work $local))
      if ((Get-Hash (Join-Path $work $local)) -ne $item.Hash) { throw "$($item.Path) was changed during the upload. Nothing was uploaded." }
      # first under another name, so that visitors never get half a file. "rename -l" fails if the file exists in the meantime
      $temporary = Join-Remote (Get-Parent $item.Path) ".nocms-$token-$local.tmp"
      $rename = if ($item.Kind -eq 'new') { 'rename -l' } else { 'rename' }
      $commands += @("put $local `"$temporary`"", "-chmod 644 `"$temporary`"", "$rename `"$temporary`" `"$($item.Path)`"")
    }
    foreach ($item in $remove) { $commands += "rm `"$($item.Path)`"" }
    foreach ($dir in $removeDirs) { $commands += "rmdir `"$dir`"" }
    try { [void](Invoke-Sftp $commands) } catch { $failure = $_.Exception.Message }

    # what really is on the server now decides what is remembered
    $after = $null
    try { $after = Get-RemoteState (Get-Sorted @($do | ForEach-Object { $_.Path })) (@($ownDirs) + @($made)) } catch { if (-not $failure) { $failure = $_.Exception.Message } }
    if (-not $after) { throw "$failure`nThe state on the server could not be checked afterwards. Show a new plan. Backup: $stamp" }
    foreach ($dir in $made) { [void]$ownDirs.Add($dir) }
    foreach ($dir in @($ownDirs)) { if (-not $after.Listing.ContainsKey($dir)) { [void]$ownDirs.Remove($dir) } }
    $before = New-Map
    if ($Undo) { foreach ($file in @($plan.Wanted.Backup.files)) { $before[$file.path] = $file.known } }
    foreach ($item in $do) {
      $now = if ($after.Files.ContainsKey($item.Path)) { $after.Files[$item.Path].Hash } else { $null }
      if ($now -ne $item.Hash) {
        if (-not $failure) { $failure = "After the upload, $($item.Path) on the server is not as expected." }
        continue
      }
      # after undoing, a file belongs to the website only if it did before
      if ($PartOf -and $item.Path -ceq $PartOf) { if ($newPart) { [void]$partFiles.Add($PartOf) } else { [void]$partFiles.Remove($PartOf) }; continue }
      if ($Undo -and $now -and (Test-Part $item.Local)) { [void]$known.Remove($item.Path); [void]$partFiles.Add($item.Path); continue }
      if ($partFiles.Contains($item.Path)) { if (-not $now) { [void]$partFiles.Remove($item.Path) }; continue }
      if (-not $now -or ($Undo -and -not $before[$item.Path])) { [void]$known.Remove($item.Path) } else { $known[$item.Path] = $now }
    }
    foreach ($dir in $after.Listing.Keys) {
      foreach ($name in $after.Listing[$dir].Keys) { if ($name.StartsWith(".nocms-$token-")) { "LEFT OVER, a temporary file of this upload: $(Join-Remote $dir $name)" } }
    }
  }
  if ($foreignMemory) { Move-Item -LiteralPath $memoryFile -Destination (Join-Path $deployDir ('sftp-until-' + [DateTime]::UtcNow.ToString("yyyyMMdd'T'HHmmss'Z'") + '.json')) }
  if (-not $Undo) { foreach ($item in $plan.Items) { if ($item.Kind -ne 'same') { continue }; if ($PartOf -and $item.Path -ceq $PartOf) { [void]$partFiles.Add($PartOf) } else { $known[$item.Path] = $item.Hash } } }
  Write-Json $memoryFile ([pscustomobject]@{
      host = $hostName; path = $remotePath
      files = @(Get-Sorted $known.Keys | ForEach-Object { $_ } | ForEach-Object { [pscustomobject]@{ path = $_; hash = $known[$_] } })
      directories = @(Get-Sorted $ownDirs | ForEach-Object { $_ })
      parts = @(Get-Sorted $partFiles | ForEach-Object { $_ })
    })
  if ($stamp) { "Backup: $stamp" }
  if ($failure) { throw "The upload is incomplete. Show a new plan.`n$failure" }
  "Done: $(@($do | Where-Object { $_.Kind -eq 'new' }).Count) new, $(@($do | Where-Object { $_.Kind -eq 'overwrite' }).Count) overwritten, $($remove.Count) deleted, $($removeDirs.Count) empty directories removed"
  if ($left.Count) { "Not done, because it was not confirmed: $($left.Count)"; foreach ($item in $left) { "  $($item.Kind): $($item.Path)" } }
}

# --------------------------------------------------------------------------------------------------

if ($Action -eq 'Upload' -and -not $PlanId) { throw 'Upload needs the -PlanId of a plan the user has confirmed.' }
[void][IO.Directory]::CreateDirectory($work)
try {
  $plan = Get-Plan (Get-Wanted)
  if ($Action -eq 'Plan') { Show-Plan $plan }
  elseif ($plan.Id -ne $PlanId) { throw 'Nothing was uploaded: files or the server changed since this plan. Show a new plan and ask again.' }
  else { Invoke-Upload $plan }
} finally { Remove-Item -LiteralPath $work -Recurse -Force }
