# Local PowerShell 5.1/7; no credentials in arguments, history, JSON files or stdout.
param(
  [Parameter(Mandatory=$true)][string]$PreviewUrl,
  [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{40}$')][string]$Commit
)
$ErrorActionPreference='Stop'
function Reveal([Security.SecureString]$value) {
  $bstr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}
$oldEncoding=$OutputEncoding
$exit=2
try {
  $uri=[Uri]$PreviewUrl
  if ($uri.Scheme -ne 'https' -or $uri.Host -notmatch '^aliadoresico-[a-z0-9]{8,16}-blademirs-projects\.vercel\.app$' -or $uri.AbsolutePath -ne '/' -or $uri.Query -or $uri.Fragment -or $uri.UserInfo -or -not $uri.IsDefaultPort) { throw 'Usa solo URL unica del Preview aliadoresico, no URL de rama.' }
  $key=Read-Host 'Supabase: clave publishable (no service_role)' -AsSecureString
  $keyText=(Reveal $key)
  if ($keyText -cnotmatch '^sb_publishable_[A-Za-z0-9_-]+$') {
    Write-Output 'AUTH_LIVE_QA={"status":"NO_GO","failure":"SOLO_CLAVE_PUBLICABLE"}'
    exit 2
  }
  $bypass=Read-Host 'Vercel: secreto temporal Protection Bypass for Automation del proyecto QA' -AsSecureString
  $a=Read-Host 'Contrasena QA A (qa-a-20261222@example.com)' -AsSecureString
  $b=Read-Host 'Contrasena QA B (qa-b-20261222@example.com)' -AsSecureString
  $payload=@{key=$keyText;bypass=(Reveal $bypass);a=(Reveal $a);b=(Reveal $b)} | ConvertTo-Json -Compress
  $OutputEncoding=New-Object System.Text.UTF8Encoding($false)
  $payload | & node (Join-Path $PSScriptRoot 'auth-live-qa.mjs') $PreviewUrl $Commit
  $exit=$LASTEXITCODE
} finally {
  $payload=$null; $keyText=$null; $key=$null; $bypass=$null; $a=$null; $b=$null
  $OutputEncoding=$oldEncoding
}
exit $exit
