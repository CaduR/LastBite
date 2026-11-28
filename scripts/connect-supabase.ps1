$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

function Invoke-Vercel {
    & npx.cmd --yes vercel @args
    if ($LASTEXITCODE -ne 0) { throw "A Vercel retornou o código $LASTEXITCODE." }
}

$project = 'lastbite'
$scope = 'cadurs-projects'
Write-Host 'Conectando ao projeto LastBite na Vercel.'
& npx.cmd --yes vercel whoami
if ($LASTEXITCODE -ne 0) { Invoke-Vercel login }
Invoke-Vercel link --yes --project $project --scope $scope

$password = Read-Host 'Digite a senha do BANCO Supabase e pressione Enter' -AsSecureString
if ($password.Length -eq 0) { throw 'Nenhuma senha informada.' }
$encoded = [uri]::EscapeDataString([System.Net.NetworkCredential]::new('', $password).Password)
$prefix = 'postgresql://postgres.ejqyqdejiafdldajjepa:' + $encoded + '@aws-2-us-east-1.pooler.supabase.com:'
$certPath = Join-Path (Get-Location) 'certs\supabase-prod-ca-2021.crt'
$certPem = Get-Content -LiteralPath $certPath -Raw
$certBase64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($certPem))
try {
    $env:DATABASE_URL_UNPOOLED = $prefix + '5432/postgres'
    $env:DATABASE_SSL_CA_BASE64 = $certBase64
    $env:CI = '1'
    $migrationLog = Join-Path $env:TEMP 'lastbite-db-migrate.log'
    $previousErrorActionPreference = $ErrorActionPreference
    try {
        # PowerShell can promote native stderr into terminating errors. Keep diagnostics visible.
        $ErrorActionPreference = 'Continue'
        & node.exe .\scripts\check-db-connection.mjs
        $connectionExitCode = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }
    if ($connectionExitCode -ne 0) { throw 'Pré-verificação PostgreSQL falhou; migração e configuração na Vercel não foram alteradas.' }

    try {
        $ErrorActionPreference = 'Continue'
        & .\node_modules\.bin\drizzle-kit.cmd migrate 2>&1 | Tee-Object -FilePath $migrationLog
        $migrationExitCode = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }
    if ($migrationExitCode -ne 0) {
        Write-Host "Saída completa da migração: $migrationLog" -ForegroundColor Yellow
        throw "Migração falhou (código $migrationExitCode). A configuração na Vercel não foi alterada."
    }
    $runtimeUrl = $prefix + '6543/postgres'
    $runtimeUrl | & npx.cmd --yes vercel env add DATABASE_URL production --sensitive --force --scope $scope
    if ($LASTEXITCODE -ne 0) { throw 'A Vercel não aceitou DATABASE_URL.' }
    $certBase64 | & npx.cmd --yes vercel env add DATABASE_SSL_CA_BASE64 production --sensitive --force --scope $scope
    if ($LASTEXITCODE -ne 0) { throw 'A Vercel não aceitou DATABASE_SSL_CA_BASE64.' }
    Invoke-Vercel deploy --prod --yes --scope $scope

    $base = 'https://lastbite-roan.vercel.app'
    $inputData = @{
        example = 'express'; portions = 1; delivery_mode = 'municipal_pickup'
        scenarioId = [guid]::NewGuid().ToString()
    }
    $triage = Invoke-RestMethod "$base/api/triage" -Method Post -ContentType 'application/json' -Body ($inputData | ConvertTo-Json)
    if (!$triage.persistedId) { throw 'A URL pública ainda não confirmou a gravação no Supabase.' }
    $inputData.persistedId = $triage.persistedId
    $inputData.expiresAt = $triage.expiresAt
    $null = Invoke-RestMethod "$base/api/routes" -Method Post -ContentType 'application/json' -Body ($inputData | ConvertTo-Json)
    $receipt = Invoke-RestMethod "$base/api/receipts" -Method Post -ContentType 'application/json' -Body (@{ persistedId = $triage.persistedId } | ConvertTo-Json)
    if (!$receipt.delivered) { throw 'A URL pública não confirmou o recebimento.' }
    Write-Host 'CONCLUÍDO: a demo pública gravou a doação, a rota e o recebimento no Supabase.' -ForegroundColor Green
} finally {
    Remove-Item Env:DATABASE_URL_UNPOOLED -ErrorAction SilentlyContinue
    Remove-Item Env:DATABASE_SSL_CA_BASE64 -ErrorAction SilentlyContinue
    Remove-Item Env:CI -ErrorAction SilentlyContinue
    Remove-Variable password, encoded, prefix, runtimeUrl, certPath, certPem, certBase64, migrationLog, migrationExitCode, connectionExitCode, previousErrorActionPreference -ErrorAction SilentlyContinue
}
