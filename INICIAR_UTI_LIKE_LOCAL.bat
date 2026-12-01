@echo off
setlocal
cd /d "%~dp0"

set "UTI_LIKE_CREDENTIAL_DIR=%LOCALAPPDATA%\UtiLikeLocal"
set "UTI_LIKE_CREDENTIAL_FILE=%UTI_LIKE_CREDENTIAL_DIR%\credentials.json"

if /I "%~1"=="redefinir" goto configurar
if not exist "%UTI_LIKE_CREDENTIAL_FILE%" goto configurar
goto iniciar

:configurar
echo Uti Like - configuracao protegida por DPAPI
echo As credenciais serao vinculadas ao usuario Windows atual.
echo Banco exclusivo: 127.0.0.1:5432/utilike_local (sem SSL)
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop'; $dir = $env:UTI_LIKE_CREDENTIAL_DIR; $path = $env:UTI_LIKE_CREDENTIAL_FILE; New-Item -ItemType Directory -Path $dir -Force | Out-Null; $dbUser = Read-Host 'Usuario do PostgreSQL local (Enter = postgres)'; if ([string]::IsNullOrWhiteSpace($dbUser)) { $dbUser = 'postgres' }; $dbSecure = Read-Host 'Senha do PostgreSQL local' -AsSecureString; $adminSecure = Read-Host 'Senha do administrador local (admin)' -AsSecureString; $record = [pscustomobject]@{ version = 1; dbUser = $dbUser; dbPassword = (ConvertFrom-SecureString $dbSecure); adminPassword = (ConvertFrom-SecureString $adminSecure) }; $record | ConvertTo-Json -Compress | Set-Content -LiteralPath $path -Encoding UTF8; Write-Host ('Credenciais DPAPI salvas em ' + $path)"
if errorlevel 1 (
  echo.
  echo ERRO: nao foi possivel salvar as credenciais protegidas.
  pause
  exit /b 1
)
echo.
goto iniciar

:iniciar
echo Uti Like - inicializacao local segura
echo Banco exclusivo: 127.0.0.1:5432/utilike_local (sem SSL)
echo Nenhuma migracao sera executada por este iniciador.
echo.
start "Uti Like Local" "http://localhost:3000"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0INICIAR_UTI_LIKE_LOCAL.ps1"

if errorlevel 1 (
  echo.
  echo A Uti Like foi encerrada. Se a senha mudou, execute o arquivo de redefinicao.
  pause
)
endlocal
