# Windows: fetches the official Node.js from nodejs.org into runtime\ in the game folder, checked against the fingerprint published there. Nothing is installed on the computer.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$from = 'https://nodejs.org/dist/latest-v22.x'; $dir = Join-Path $PSScriptRoot 'runtime'; $new = Join-Path $dir 'node.new'
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'arm64' } else { 'x64' }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $sums = Join-Path $dir 'sums.txt'; Invoke-WebRequest -UseBasicParsing "$from/SHASUMS256.txt" -OutFile $sums
  $line = Get-Content $sums | Where-Object { $_ -match "^([0-9a-f]{64})\s+win-$arch/node\.exe$" } | Select-Object -First 1; Remove-Item $sums
  if (-not $line) { throw 'there is no build for this computer' }
  Invoke-WebRequest -UseBasicParsing "$from/win-$arch/node.exe" -OutFile $new
  if ((Get-FileHash -Algorithm SHA256 $new).Hash -ne $line.Substring(0, 64)) { throw 'the download was damaged' }
  Move-Item -Force $new (Join-Path $dir 'node.exe')
} catch { if (Test-Path $new) { Remove-Item $new }; Write-Host "Could not get Node.js: $($_.Exception.Message)"; exit 1 }
