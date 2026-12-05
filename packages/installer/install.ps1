# Sixfold one-line installer for Windows (PowerShell 5.1+ or PowerShell 7).
#   irm https://raw.githubusercontent.com/globalkonvict/sixfold/main/packages/installer/install.ps1 | iex
#   & ([scriptblock]::Create((irm <same url>))) --theme hardwire --dry-run    (arguments go to `npx sixfold`)
# With Node.js 20+ it runs the full installer (`npx sixfold`). Without Node it installs the two extensions with the
# editor's own CLI, verified against the release's SHA256SUMS, and the editor's first-run notification does the rest.
# It never asks for administrator rights.
$ErrorActionPreference = 'Stop'
# Run as a file, report through the exit code. Piped into iex, `exit` would close the user's own window: return instead.
$AsFile = [bool]$PSCommandPath
$Version = '0.1.0'
$Repo = 'globalkonvict/sixfold'
$Package = if ($env:SIXFOLD_PACKAGE) { $env:SIXFOLD_PACKAGE } else { "sixfold@$Version" }   # test hook: a local package folder

function Get-NodeMajor {
  try { [int](& node -p "process.versions.node.split('.')[0]") } catch { 0 }
}

if (-not $env:SIXFOLD_FORCE_FALLBACK -and (Get-Command node -ErrorAction SilentlyContinue) -and (Get-Command npx -ErrorAction SilentlyContinue) -and ((Get-NodeMajor) -ge 20)) {
  # npm's npx.ps1 rebuilds its arguments from the caller's source text, which loses splatted @args; npx.cmd passes them through.
  $npx = if (Get-Command npx.cmd -ErrorAction SilentlyContinue) { 'npx.cmd' } else { 'npx' }
  & $npx --yes $Package @args
  if ($AsFile) { exit $LASTEXITCODE }; return
}

# --- Fallback: no Node.js 20+ -----------------------------------------------------------------------------------
$Dry = $args -contains '--dry-run'
Write-Host 'Node.js 20+ was not found, so this installs the Sixfold extensions only.'
Write-Host 'Open the editor afterwards: a notification offers "Apply full makeover", "Colors only" or "What will change?".'

$clis = New-Object System.Collections.Generic.List[string]
foreach ($c in 'code', 'code-insiders', 'cursor', 'windsurf', 'codium', 'antigravity-ide') {
  $cmd = Get-Command "$c.cmd" -ErrorAction SilentlyContinue
  if ($cmd -and -not $clis.Contains($cmd.Source)) { $clis.Add($cmd.Source) }
}
$known = @{ 'Microsoft VS Code' = 'code'; 'Microsoft VS Code Insiders' = 'code-insiders'; 'cursor' = 'cursor'; 'Windsurf' = 'windsurf'; 'VSCodium' = 'codium'; 'Antigravity IDE' = 'antigravity-ide' }
foreach ($base in @((Join-Path $env:LOCALAPPDATA 'Programs'), $env:ProgramFiles)) {
  if (-not $base) { continue }
  foreach ($dir in $known.Keys) {
    $p = Join-Path $base "$dir\bin\$($known[$dir]).cmd"
    if ((Test-Path $p) -and -not $clis.Contains($p)) { $clis.Add($p) }
  }
}
if ($clis.Count -eq 0) {
  Write-Host 'No VS Code-based editor CLI found (code, cursor, windsurf, codium, antigravity-ide). Install one and try again.'
  if ($AsFile) { exit 1 }; return
}

$base = if ($env:SIXFOLD_RELEASE_BASE) { $env:SIXFOLD_RELEASE_BASE } else { "https://github.com/$Repo/releases/download/v$Version" }   # test hook: a locally served release
$files = @("sixfold-themes-$Version.vsix", "sixfold-$Version.vsix")
if ($Dry) {
  Write-Host "Dry run. Would download $($files -join ' and ') from $base, check them against SHA256SUMS, and install them with:"
  foreach ($c in $clis) { Write-Host "  `"$c`" --install-extension <both files> --force" }
  if ($AsFile) { exit 0 }; return
}

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("sixfold-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing -Uri "$base/SHA256SUMS" -OutFile (Join-Path $tmp 'SHA256SUMS')
  $sums = @{}
  foreach ($line in Get-Content (Join-Path $tmp 'SHA256SUMS')) {
    $parts = $line.Trim() -split '\s+'
    if ($parts.Count -ge 2) { $sums[$parts[1].TrimStart('*')] = $parts[0].ToLower() }
  }
  foreach ($f in $files) {
    $out = Join-Path $tmp $f
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$f" -OutFile $out
    $got = (Get-FileHash -Algorithm SHA256 $out).Hash.ToLower()
    if ($sums[$f] -ne $got) { Write-Host "Checksum mismatch for $f. Nothing was installed."; if ($AsFile) { exit 1 }; return }
  }
  foreach ($c in $clis) {
    Write-Host "Installing into $c"
    # Antigravity IDE's CLI crashes on about 2 runs in 5 ("... is NOT registered"); retry that crash only.
    # PowerShell 5.1 turns anything a program writes to stderr into an error, and 'Stop' would end the script on the
    # editor CLI's harmless warnings (a Node deprecation notice). Judge the CLI by its exit code instead.
    $ErrorActionPreference = 'Continue'
    for ($i = 0; $i -lt 5; $i++) {
      $out = & $c --install-extension (Join-Path $tmp $files[0]) --install-extension (Join-Path $tmp $files[1]) --force 2>&1 | ForEach-Object { "$_" } | Out-String
      $code = $LASTEXITCODE
      if ($code -eq 0 -or $out -notmatch 'is NOT registered') { break }
    }
    $ErrorActionPreference = 'Stop'
    Write-Host $out
    if ($code -ne 0) { throw "$c failed with exit code $code" }
  }
  Write-Host 'Done. Open your editor and choose "Apply full makeover" or "Colors only" in the Sixfold notification.'
} finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
