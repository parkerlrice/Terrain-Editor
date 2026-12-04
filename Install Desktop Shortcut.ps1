$ErrorActionPreference = 'Stop'
Write-Host ''
Write-Host 'Terrain Editor - desktop shortcut'
Write-Host ''
$url = Read-Host 'Paste your website link (for example https://yourname.github.io/terrain-editor/)'
if (-not $url -or $url -notmatch '^https?://') {
  Write-Host 'That does not look like a web link. Nothing was changed.'
  Read-Host 'Press Enter to close'
  exit 1
}
$dir = Join-Path $env:LOCALAPPDATA 'TerrainEditor'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$icon = Join-Path $dir 'icon.ico'
Copy-Item (Join-Path $PSScriptRoot 'icon.ico') $icon -Force
$desk = [Environment]::GetFolderPath('Desktop')

# remove older shortcuts so there is only one
foreach ($n in 'CS2 Map Builder.url', 'Terrain Editor.url', 'Terrain Editor.lnk') {
  Remove-Item (Join-Path $desk $n) -ErrorAction SilentlyContinue
}

# look for Google Chrome in the usual places
$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if ($chrome) {
  $ws = New-Object -ComObject WScript.Shell
  $lnk = $ws.CreateShortcut((Join-Path $desk 'Terrain Editor.lnk'))
  $lnk.TargetPath = $chrome
  $lnk.Arguments = $url
  $lnk.IconLocation = $icon
  $lnk.Description = 'Terrain Editor'
  $lnk.Save()
  Write-Host 'Made a shortcut that opens in Google Chrome.'
} else {
  $lines = @('[InternetShortcut]', "URL=$url", "IconFile=$icon", 'IconIndex=0')
  Set-Content -Path (Join-Path $desk 'Terrain Editor.url') -Value $lines -Encoding ASCII
  Write-Host 'Chrome was not found, so the shortcut opens in your default browser instead.'
}

New-Item -ItemType Directory -Force -Path (Join-Path $desk 'Terrain Editor Saves') | Out-Null
Write-Host ''
Write-Host 'Done. On your Desktop you now have:'
Write-Host '  - Terrain Editor (click it to open the newest version)'
Write-Host '  - Terrain Editor Saves (a folder for your saves; choose it in File > Choose Save Folder)'
Write-Host ''
Read-Host 'Press Enter to close'
