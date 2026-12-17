param(
    [Parameter(Mandatory)][ValidatePattern('^[0-9A-Fa-f]{40}$')][string]$Thumbprint,
    [ValidateSet('x64','x86')][string]$Arch='x64',
    [string]$TimestampUrl='http://timestamp.digicert.com'
)
$ErrorActionPreference='Stop'
$tool=(Get-Command signtool.exe -ErrorAction Stop).Source
$nsis=(Get-Command makensis.exe -ErrorAction Stop).Source
$cert=Get-Item "Cert:\CurrentUser\My\$Thumbprint"
if(!$cert.HasPrivateKey -or $cert.NotAfter -lt (Get-Date)){throw 'A valid code signing certificate with a private key is required'}
function Sign-OrbitArtifact([string]$File){
    & $tool sign /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl /td SHA256 $File
    if($LASTEXITCODE){throw "Signing failed for $File"}
    & $tool verify /pa /v $File
    if($LASTEXITCODE){throw "Verification failed for $File"}
}
$suffix=if($Arch -eq 'x86'){'-x86'}else{''}
$folder="Desktop$suffix"
Sign-OrbitArtifact "$folder/orbit-limits.exe"
if($suffix){& $nsis /DX86 installer.nsi}else{& $nsis installer.nsi}
if($LASTEXITCODE){throw 'Installer build failed'}
Sign-OrbitArtifact "Orbit-Limits-Setup$suffix.exe"
$stage=New-Item -ItemType Directory -Path "work/portable-$([guid]::NewGuid())"
foreach($item in 'orbit-limits.exe','WebView2Loader.dll','LICENSE.txt','NOTICE.txt','Manrope-LICENSE.txt','ICONS-LICENSE.txt','Orbit-LICENSE.txt'){
    Copy-Item "$folder/$item" $stage.FullName
}
'[Orbit]' | Set-Content "$($stage.FullName)/portable.ini"
Compress-Archive "$($stage.FullName)/*" -DestinationPath "Orbit-Limits-Portable$suffix.zip" -Force
