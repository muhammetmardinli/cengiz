$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputRoot = Join-Path $projectRoot 'artifacts'
$stage = Join-Path $outputRoot "batmanlife-source-$stamp"
New-Item -ItemType Directory -Path $stage -Force | Out-Null
$excluded = '[\\/](node_modules|\.next|\.git|local-data|coverage|dist|build|artifacts)[\\/]'
$files = @()
foreach ($folder in @('apps', 'packages', 'scripts', ('Y' + [char]0x00f6 + 'netim'))) {
  $files += Get-ChildItem -LiteralPath (Join-Path $projectRoot $folder) -File -Recurse | Where-Object {
    $_.FullName -notmatch $excluded -and $_.Name -notmatch '^(\.env|Thumbs\.db|\.DS_Store)' -and $_.Name -notmatch '\.(log|tsbuildinfo|dump|backup|zip|pem|key|pfx)$'
  }
}
foreach ($name in @('package.json','package-lock.json','README.md','eslint.config.mjs','.gitignore','.gitattributes','.env.example','UPLOAD-README.md')) {
  $files += Get-Item -LiteralPath (Join-Path $projectRoot $name)
}
$manifest = foreach ($file in $files) {
  $relative = $file.FullName.Substring($projectRoot.Length + 1)
  $target = Join-Path $stage $relative
  New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
  Copy-Item -LiteralPath $file.FullName -Destination $target
  [pscustomobject]@{path=$relative.Replace('\','/'); bytes=$file.Length; sha256=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash}
}
$manifest | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $stage 'FILES.json') -Encoding UTF8
$zip = "$stage.zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip)
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
  if ($archive.Entries.Count -ne ($files.Count + 1)) { throw 'Archive entry count mismatch' }
  foreach ($entry in $archive.Entries) {
    if ($entry.FullName -match '(^|/)(node_modules|\.next|local-data|\.git)/|(^|/)\.env\.local$') { throw 'Excluded file in archive' }
  }
} finally { $archive.Dispose() }
$hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
"$hash  $(Split-Path $zip -Leaf)" | Set-Content -LiteralPath "$zip.sha256" -Encoding ASCII
[pscustomobject]@{archive=$zip; files=$files.Count; bytes=(Get-Item $zip).Length; sha256=$hash}
