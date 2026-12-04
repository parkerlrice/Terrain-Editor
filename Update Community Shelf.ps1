$ErrorActionPreference = 'Stop'
# Rebuilds library\index.json from every .tobj file in the library folder.
$lib = Join-Path $PSScriptRoot 'library'
if (-not (Test-Path $lib)) { Write-Host 'There is no library folder next to this script.'; Read-Host 'Press Enter to close'; exit 1 }
$items = @()
foreach ($f in Get-ChildItem $lib -Filter *.tobj) {
  $b = [IO.File]::ReadAllBytes($f.FullName)
  if ([Text.Encoding]::ASCII.GetString($b, 0, 8) -ne 'TOBJ0001') { Write-Host ('Skipping ' + $f.Name + ' (not an object file)'); continue }
  $len = ([int]$b[8] -shl 24) -bor ([int]$b[9] -shl 16) -bor ([int]$b[10] -shl 8) -bor [int]$b[11]
  $meta = ([Text.Encoding]::UTF8.GetString($b, 12, $len) | ConvertFrom-Json).meta
  $meta | Add-Member -NotePropertyName file -NotePropertyValue ('library/' + $f.Name) -Force
  $items += $meta
  Write-Host ('Added ' + $meta.title)
}
$json = ConvertTo-Json -InputObject @{ items = @($items) } -Depth 6 -Compress
[IO.File]::WriteAllText((Join-Path $lib 'index.json'), $json, (New-Object Text.UTF8Encoding $false))
Write-Host ''
Write-Host ('library\index.json now lists ' + $items.Count + ' object(s). Upload the library folder to GitHub.')
Read-Host 'Press Enter to close'
