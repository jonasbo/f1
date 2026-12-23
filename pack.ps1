# Packs release/win-unpacked, made by npm run build, into an installer and an update package.
# Needs vpk: dotnet tool install -g vpk --version 1.2.161, the same version as the velopack package.
param([Parameter(Mandatory)][string]$Version, [string]$Output = 'dist')
$ErrorActionPreference = 'Stop'

# The ID is also the folder in %LOCALAPPDATA% that updates replace and the uninstaller deletes.
# The seasons are elsewhere, in %APPDATA%\F1 Klassement.
vpk pack --packId F1Klassement --packTitle 'F1 Klassement' --packAuthors 'F1 Klassement' `
    --packVersion $Version --runtime win-x64 --packDir release/win-unpacked --mainExe 'F1 Klassement.exe' `
    --icon app/icon.ico --aumid nl.klassement.f1 --shortcuts 'Desktop,StartMenuRoot' `
    --delta None --noPortable --skip-updates --outputDir $Output
if ($LASTEXITCODE) { exit $LASTEXITCODE }
