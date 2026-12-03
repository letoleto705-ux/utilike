$ErrorActionPreference = 'Stop'
$record = Get-Content -Raw -LiteralPath $env:UTI_LIKE_CREDENTIAL_FILE | ConvertFrom-Json
if ($record.version -ne 1 -or [string]::IsNullOrWhiteSpace($record.dbUser) -or [string]::IsNullOrWhiteSpace($record.dbPassword) -or [string]::IsNullOrWhiteSpace($record.adminPassword)) { throw 'Arquivo de credenciais invalido. Use REDEFINIR_CREDENCIAIS_UTI_LIKE_LOCAL.bat.' }
$dbSecure = ConvertTo-SecureString $record.dbPassword
$adminSecure = ConvertTo-SecureString $record.adminPassword
$dbPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($dbSecure)
$adminPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($adminSecure)
$loaded = @()
try {
  $dbPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($dbPtr)
  $adminPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($adminPtr)
  $env:DATABASE_URL = 'postgresql://' + [Uri]::EscapeDataString([string]$record.dbUser) + ':' + [Uri]::EscapeDataString($dbPassword) + '@127.0.0.1:5432/utilike_local'
  $env:PGSSLMODE = 'disable'; $env:JWT_SECRET = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
  $env:ADMIN_USUARIO = 'admin'; $env:ADMIN_SENHA = $adminPassword; $env:NODE_ENV = 'development'; $env:PORT = '3000'
  $env:UTI_LIKE_LOCAL_SAFE_MODE = 'true'; $env:CHECKOUT_UK_TEST_MODE = 'true'
  # Somente variaveis CJ explicitamente autorizadas sao importadas do .env local.
  $allowed = @('CJ_API_KEY','AWESOME_API_KEY','CJ_USD_BRL','CJ_TRANSLATE_URL','CJ_TRANSLATE_KEY','ALIEXPRESS_APP_KEY','ALIEXPRESS_APP_SECRET','ALIEXPRESS_ACCESS_TOKEN','ALIEXPRESS_REFRESH_TOKEN','ALIEXPRESS_CALLBACK_URL','ALIEXPRESS_TOKEN_ENCRYPTION_KEY','ALIEXPRESS_TARGET_LANGUAGE','ALIEXPRESS_TARGET_CURRENCY','ALIEXPRESS_SHIP_TO_COUNTRY','ALIEXPRESS_ENABLED')
  $envPath = Join-Path $PSScriptRoot '.env'
  if (Test-Path -LiteralPath $envPath) {
    foreach ($line in Get-Content -LiteralPath $envPath) {
      if ($line -match '^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$') {
        $name = $matches[1]; $value = $matches[2].Trim()
        if ($value.Length -ge 2 -and (($value[0] -eq '"' -and $value[$value.Length-1] -eq '"') -or ($value[0] -eq "'" -and $value[$value.Length-1] -eq "'"))) { $value = $value.Substring(1,$value.Length-2) }
        if ($name -cnotin $allowed) { continue }
        [Environment]::SetEnvironmentVariable($name,$value,'Process'); $loaded += $name
      }
    }
  }
  & node (Join-Path $PSScriptRoot 'server.js')
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($dbPtr); [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($adminPtr)
  Remove-Item Env:DATABASE_URL,Env:PGSSLMODE,Env:JWT_SECRET,Env:ADMIN_USUARIO,Env:ADMIN_SENHA,Env:NODE_ENV,Env:PORT,Env:UTI_LIKE_LOCAL_SAFE_MODE,Env:CHECKOUT_UK_TEST_MODE -ErrorAction SilentlyContinue
  foreach ($name in @('CJ_API_KEY','AWESOME_API_KEY','CJ_USD_BRL','CJ_TRANSLATE_URL','CJ_TRANSLATE_KEY','ALIEXPRESS_APP_KEY','ALIEXPRESS_APP_SECRET','ALIEXPRESS_ACCESS_TOKEN','ALIEXPRESS_REFRESH_TOKEN','ALIEXPRESS_CALLBACK_URL','ALIEXPRESS_TOKEN_ENCRYPTION_KEY','ALIEXPRESS_TARGET_LANGUAGE','ALIEXPRESS_TARGET_CURRENCY','ALIEXPRESS_SHIP_TO_COUNTRY','ALIEXPRESS_ENABLED')) { Remove-Item "Env:$name" -ErrorAction SilentlyContinue }
}
