[CmdletBinding()]
param(
    [ValidateSet('Sketch','Formal','Hybrid')][string]$Mode = 'Sketch',
    [switch]$CheckOnly,
    [string]$LicensedFontDirectory
)
$ErrorActionPreference = 'Stop'
$systemFonts = Join-Path $env:WINDIR 'Fonts'
$userFonts = Join-Path $env:LOCALAPPDATA 'Microsoft/Windows/Fonts'
$key = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
$hand = @(@('Nanum Pen','NanumPenScript-Regular.ttf'), @('Segoe Print','segoepr.ttf'))
$print = @(@('Malgun Gothic','malgun.ttf'), @('Arial','arial.ttf'))
$required = $hand
if ($Mode -eq 'Formal') { $required = $print }
if ($Mode -eq 'Hybrid') { $required = $print + $hand }
Add-Type -AssemblyName System.Drawing
function Has-Family($name) {
    $collection = New-Object System.Drawing.Text.InstalledFontCollection
    try {
        foreach ($family in $collection.Families) {
            if ($family.Name -eq $name -or $family.GetName(1033) -eq $name) { return $true }
        }
        return $false
    } finally { $collection.Dispose() }
}
foreach ($font in $required) {
    $name, $file = $font
    if (Has-Family $name) { Write-Output "Available: $name"; continue }
    if ($CheckOnly) { throw "Font missing: $name. Run ensure-fonts.ps1 -Mode $Mode." }
    $source = if ($name -eq 'Nanum Pen') {
        Join-Path $PSScriptRoot "../assets/nanum-pen/$file"
    } elseif ($LicensedFontDirectory) {
        Join-Path $LicensedFontDirectory $file
    } else { Join-Path $systemFonts $file }
    if (!(Test-Path -LiteralPath $source -PathType Leaf)) {
        throw "Missing $name ($file). Supply a licensed Windows font folder using -LicensedFontDirectory, or restore the font through Windows."
    }
    $privateFonts = New-Object System.Drawing.Text.PrivateFontCollection
    try {
        $privateFonts.AddFontFile((Resolve-Path -LiteralPath $source).Path)
        if ($name -notin @($privateFonts.Families | ForEach-Object { $_.GetName(1033) })) { throw "Unexpected family in $source" }
    } finally { $privateFonts.Dispose() }
    if (-not ('SketchFontApi' -as [type])) {
        Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class SketchFontApi {
    [DllImport("gdi32.dll", CharSet=CharSet.Unicode)] public static extern int AddFontResourceW(string path);
    [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr hwnd, uint msg, UIntPtr w, IntPtr l, uint flags, uint timeout, out UIntPtr result);
}
"@
    }
    New-Item -ItemType Directory -Path $userFonts -Force | Out-Null
    $dest = Join-Path $userFonts $file
    if (Test-Path -LiteralPath $dest) {
        if ((Get-FileHash $dest).Hash -ne (Get-FileHash $source).Hash) { throw "Existing font file differs: $dest" }
    } else { Copy-Item -LiteralPath $source -Destination $dest }
    if ([SketchFontApi]::AddFontResourceW($dest) -lt 1) { throw "Windows could not load $dest" }
    if (!(Test-Path $key)) { New-Item $key -Force | Out-Null }
    New-ItemProperty -Path $key -Name "$name (TrueType)" -Value $dest -PropertyType String -Force | Out-Null
    $result = [UIntPtr]::Zero
    [void][SketchFontApi]::SendMessageTimeout([IntPtr]0xffff,0x1d,[UIntPtr]::Zero,[IntPtr]::Zero,2,200,[ref]$result)
    Write-Output "Installed for current user: $name"
}
