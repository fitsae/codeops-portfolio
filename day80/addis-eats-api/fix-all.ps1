<#
  fix-all.ps1 - checks the environment, fixes what can be fixed safely, runs the Day 74 checks.
  Run from the project root:
      powershell -ExecutionPolicy Bypass -File .\fix-all.ps1
  It never prints secret values and never commits to git. Each step prints PASS, FAIL or FIX.
#>

$ErrorActionPreference = 'Continue'
$Root = (Get-Location).Path
$script:Failures = @()
$script:Results  = @()

function Record($name, $status, $detail) {
    $script:Results += [pscustomobject]@{ Check = $name; Status = $status; Detail = $detail }
    $color = switch ($status) { 'PASS' { 'Green' } 'FIX' { 'Yellow' } default { 'Red' } }
    Write-Host ("[{0}] {1} - {2}" -f $status, $name, $detail) -ForegroundColor $color
    if ($status -eq 'FAIL') { $script:Failures += $name }
}

function Step($title) { Write-Host "`n== $title ==" -ForegroundColor Cyan }

function Find-Tool($names) {
    foreach ($n in $names) {
        $c = Get-Command $n -ErrorAction SilentlyContinue
        if ($c) { return $c.Source }
    }
    return $null
}

# ---------------------------------------------------------------- 1. Tools
Step '1. Tools'
$node = Find-Tool @('node')
if ($node) { Record 'Node.js' 'PASS' ("{0} at {1}" -f (& node -v), $node) } else { Record 'Node.js' 'FAIL' 'not on PATH. Install Node 22 LTS.' }
$npm = Find-Tool @('npm')
if ($npm) { Record 'npm' 'PASS' (& npm -v) } else { Record 'npm' 'FAIL' 'not on PATH' }
$git = Find-Tool @('git')
if ($git) { Record 'Git' 'PASS' (& git --version) } else { Record 'Git' 'FAIL' 'not on PATH' }
$bash = 'C:\Program Files\Git\bin\bash.exe'
if (Test-Path $bash) { Record 'bash (Git Bash)' 'PASS' $bash } else { Record 'bash (Git Bash)' 'FAIL' 'Git for Windows not found at C:\Program Files\Git' }

# ---------------------------------------------------------------- 2. PostgreSQL
Step '2. PostgreSQL'
$pgRoots = @('C:\Program Files\PostgreSQL', 'C:\Program Files (x86)\PostgreSQL') | Where-Object { Test-Path $_ }
$psql = Find-Tool @('psql')
$pgVersions = @()
foreach ($r in $pgRoots) {
    Get-ChildItem $r -Directory -ErrorAction SilentlyContinue | ForEach-Object {
        if (Test-Path (Join-Path $_.FullName 'bin\psql.exe')) { $pgVersions += $_.FullName }
    }
}
if (-not $psql -and $pgVersions.Count -gt 0) {
    $psql = Join-Path $pgVersions[-1] 'bin\psql.exe'
}
if ($psql) {
    $ver = & $psql --version 2>$null
    Record 'psql client' 'PASS' ("{0} at {1}" -f $ver, $psql)
} else {
    Record 'psql client' 'FAIL' 'PostgreSQL is not installed. Install PostgreSQL 17 from postgresql.org and tick the command-line tools.'
}

$svc = Get-Service | Where-Object { $_.Name -like 'postgresql*' } | Select-Object -First 1
if ($svc) {
    if ($svc.Status -eq 'Running') { Record 'PostgreSQL service' 'PASS' ("{0} is Running" -f $svc.Name) }
    else {
        try { Start-Service $svc.Name -ErrorAction Stop; Record 'PostgreSQL service' 'FIX' ("{0} was stopped and is now started" -f $svc.Name) }
        catch { Record 'PostgreSQL service' 'FAIL' ("{0} cannot start. Run cmd as Administrator: net start {0}" -f $svc.Name) }
    }
} else {
    Record 'PostgreSQL service' 'FAIL' 'no postgresql* Windows service found'
}

$listening = netstat -ano | Select-String ':5432\s+.*LISTENING'
if ($listening) { Record 'Port 5432' 'PASS' 'PostgreSQL is listening' } else { Record 'Port 5432' 'FAIL' 'nothing is listening on 5432' }

# ---------------------------------------------------------------- 3. Memurai
Step '3. Redis (Memurai)'
$cli = Find-Tool @('memurai-cli')
if ($cli) {
    $ping = & $cli ping 2>$null
    if ($ping -match 'PONG') { Record 'Memurai' 'PASS' 'PONG' } else { Record 'Memurai' 'FAIL' 'memurai-cli ping did not return PONG. Run: net start Memurai' }
} else { Record 'Memurai' 'FAIL' 'memurai-cli not on PATH' }

# ---------------------------------------------------------------- 4. Project files
Step '4. Project files'
$required = @(
  'package.json', 'src\main.ts', 'src\app.module.ts', 'src\config\config.ts',
  'src\dishes\dish.policy.ts', 'src\dishes\dto\update-dish.dto.ts',
  'src\restaurants\restaurants.controller.ts', 'src\auth\auth.controller.ts',
  'scripts\authz-matrix.sh', 'scripts\attack-11-13.sh', 'attack.sh', '.env.example'
)
foreach ($f in $required) {
    if (Test-Path (Join-Path $Root $f)) { Record $f 'PASS' 'present' }
    else { Record $f 'FAIL' 'missing. Copy it from the matching day file.' }
}

if (Test-Path (Join-Path $Root 'src\dishes\dishes.controller.ts')) {
    if (Select-String -Path (Join-Path $Root 'src\dishes\dishes.controller.ts') -Pattern '@Patch' -Quiet) {
        Record 'PATCH /dishes/:id in code' 'PASS' 'route decorator found'
    } else { Record 'PATCH /dishes/:id in code' 'FAIL' 'no @Patch in dishes.controller.ts' }
}
if (Test-Path (Join-Path $Root 'src\auth\auth.controller.ts')) {
    if (Select-String -Path (Join-Path $Root 'src\auth\auth.controller.ts') -Pattern "'logout'" -Quiet) {
        Record 'POST /auth/logout in code' 'PASS' 'route decorator found'
    } else { Record 'POST /auth/logout in code' 'FAIL' 'no logout route in auth.controller.ts' }
}

# ---------------------------------------------------------------- 5. .env
Step '5. Environment file'
$envPath = Join-Path $Root '.env'
$envMap = @{}
if (Test-Path $envPath) {
    Get-Content $envPath | ForEach-Object {
        if ($_ -match '^\s*([A-Z_]+)=(.*)$') { $envMap[$matches[1]] = $matches[2].Trim() }
    }
    Record '.env exists' 'PASS' 'found'
} else { Record '.env exists' 'FAIL' 'create it from .env.example' }

foreach ($k in 'JWT_ACCESS_SECRET','JWT_REFRESH_SECRET','SEED_PASSWORD','DATABASE_URL') {
    if ($envMap[$k]) {
        $len = $envMap[$k].Length
        if ($k -like 'JWT_*' -and $len -lt 64) {
            Record $k 'FAIL' ("set but only {0} characters. Generate a 96-character value." -f $len)
        } else { Record $k 'PASS' ("set ({0} characters, value hidden)" -f $len) }
    } else { Record $k 'FAIL' 'empty or missing' }
}
if ($envMap['JWT_ACCESS_SECRET'] -and $envMap['JWT_ACCESS_SECRET'] -eq $envMap['JWT_REFRESH_SECRET']) {
    Record 'JWT secrets differ' 'FAIL' 'access and refresh secrets are identical'
}

# ---------------------------------------------------------------- 6. Database role and databases
Step '6. Database role and databases'
$pgPassword = Read-Host 'PostgreSQL superuser (postgres) password, to create the addis role (input hidden)' -AsSecureString
$pgPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pgPassword))
$env:PGPASSWORD = $pgPlain

function Q($sql, $db = 'postgres') {
    & $psql -U postgres -h localhost -d $db -tAc $sql 2>$null
}

if ($LASTEXITCODE -ne 0 -and -not (Q 'SELECT 1')) {
    Record 'Superuser login' 'FAIL' 'cannot log in as postgres with that password'
} else {
    $roleExists = (Q "SELECT 1 FROM pg_roles WHERE rolname='addis'") -eq '1'
    if ($roleExists) { Record 'Role addis' 'PASS' 'already exists' }
    else {
        $addisPass = Read-Host 'Choose the password for the new addis role (input hidden)' -AsSecureString
        $addisPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($addisPass))
        if ($addisPlain -match '[@:/#?%]') {
            Record 'Role addis' 'FAIL' 'password contains @ : / # ? % - use letters, digits and - or _ only'
        } else {
            Q "CREATE ROLE addis LOGIN PASSWORD '$addisPlain'" | Out-Null
            Record 'Role addis' 'FIX' 'created'
            $roleExists = $true
            $script:AddisPlain = $addisPlain
        }
    }
    foreach ($db in 'addis_eats','addis_bulk') {
        $exists = (Q "SELECT 1 FROM pg_database WHERE datname='$db'") -eq '1'
        if ($exists) { Record "Database $db" 'PASS' 'already exists' }
        else {
            Q "CREATE DATABASE $db OWNER addis" | Out-Null
            Record "Database $db" 'FIX' 'created'
        }
    }
    Q 'ALTER SCHEMA public OWNER TO addis' 'addis_eats' | Out-Null
}

$env:PGPASSWORD = $null
Remove-Variable pgPlain -ErrorAction SilentlyContinue

# Check the app role can connect, using the password from .env
if ($envMap['DATABASE_URL'] -match 'postgresql://addis:([^@]+)@') {
    $env:PGPASSWORD = $matches[1]
    $who = & $psql -U addis -h localhost -d addis_eats -tAc 'SELECT current_user' 2>$null
    if ($who -eq 'addis') { Record 'addis login' 'PASS' 'role connects to addis_eats' }
    else { Record 'addis login' 'FAIL' 'DATABASE_URL password does not match the addis role' }
    $env:PGPASSWORD = $null
} else {
    Record 'DATABASE_URL format' 'FAIL' 'expected postgresql://addis:PASSWORD@localhost:5432/addis_eats?schema=public'
}

# ---------------------------------------------------------------- 7. Dependencies and database schema
Step '7. Install, build, migrate, seed'
if (-not (Test-Path (Join-Path $Root 'node_modules'))) {
    npm install --silent | Out-Null
    if ($LASTEXITCODE -eq 0) { Record 'npm install' 'FIX' 'dependencies installed' } else { Record 'npm install' 'FAIL' 'see npm error log' }
} else { Record 'npm install' 'PASS' 'node_modules present' }

npm run build --silent | Out-Null
if ($LASTEXITCODE -eq 0) { Record 'npm run build' 'PASS' 'no errors' } else { Record 'npm run build' 'FAIL' 'run npm run build and send the first error block' }

if (Test-Path (Join-Path $Root 'prisma\schema.prisma')) {
    npx prisma migrate deploy 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { Record 'Prisma migrations' 'PASS' 'deployed' } else { Record 'Prisma migrations' 'FAIL' 'run npx prisma migrate dev and send the error' }
    npx prisma generate 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { Record 'Prisma client' 'PASS' 'generated' } else { Record 'Prisma client' 'FAIL' 'npx prisma generate failed' }
} else {
    Record 'Prisma schema' 'FAIL' 'prisma\schema.prisma not found. The PostgreSQL step has not been applied yet.'
}

# ---------------------------------------------------------------- 8. Server and checks
# ---------------------------------------------------------------- 8. Server and checks
Step '8. Server, matrix and attacks'
$busy = netstat -ano | Select-String ':3000\s+.*LISTENING'
if ($busy) {
    $pid3000 = ($busy -split '\s+')[-1]
    Stop-Process -Id $pid3000 -Force -ErrorAction SilentlyContinue
    Record 'Port 3000' 'FIX' ("stopped stale process {0}" -f $pid3000)
}

$server = Start-Process -FilePath 'npm' -ArgumentList 'run','start:prod' -WorkingDirectory $Root -PassThru -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Root 'server.log') -RedirectStandardError (Join-Path $Root 'server.err.log')
$up = $false
for ($i = 0; $i -lt 40 -and -not $up; $i++) {
    Start-Sleep -Seconds 2
    try {
        $code = (Invoke-WebRequest -Uri 'http://localhost:3000/api/restaurants' -UseBasicParsing -TimeoutSec 3).StatusCode
        if ($code -eq 200) { $up = $true }
    } catch {}
}
if ($up) { Record 'API answers' 'PASS' 'GET /api/restaurants returned 200' }
else { Record 'API answers' 'FAIL' 'server did not start. Open server.log and server.err.log' }

if ($up) {
    $pw = Read-Host 'SEED_PASSWORD from .env, to run the matrix (input hidden)' -AsSecureString
    $pwPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pw))
    $env:PASS = $pwPlain

    $unixRoot = ($Root -replace '\\','/') -replace '^([A-Za-z]):', '/$1'
    $matrix = & $bash -lc "cd '$unixRoot' && bash scripts/authz-matrix.sh" 2>&1
    $joined = ($matrix | Out-String)
    $fails = if ($joined -match 'failures:\s*(\d+)') { $matches[1] } else { 'unknown' }
    if ($fails -eq '0') { Record 'Authorisation matrix' 'PASS' 'failures: 0' }
    else {
        Record 'Authorisation matrix' 'FAIL' ("failures: {0}. Lines starting with FAIL are printed below." -f $fails)
        $matrix | Where-Object { $_ -match '^FAIL' } | ForEach-Object { Write-Host $_ -ForegroundColor Red }
        if ($fails -eq 'unknown') { Write-Host ($matrix | Select-Object -Last 15 | Out-String) -ForegroundColor Yellow }
    }

    $attOut = & $bash -lc "cd '$unixRoot' && bash attack.sh; bash scripts/attack-11-13.sh" 2>&1
    $attJoined = ($attOut | Out-String)
    $attFails = ([regex]::Matches($attJoined, '(?m)^FAIL')).Count
    $attOks   = ([regex]::Matches($attJoined, '(?m)^ok')).Count
    if ($attOks -eq 0) { Record 'Attacks 1-13' 'FAIL' 'no ok or FAIL lines were printed, so the attacks did not run. Run bash attack.sh by hand.' }
    elseif ($attFails -eq 0) { Record 'Attacks 1-13' 'PASS' ("{0} checks ok, no FAIL lines" -f $attOks) }
    else { Record 'Attacks 1-13' 'FAIL' ("{0} FAIL lines. Record them in SECURITY.md." -f $attFails) }

    $env:PASS = $null
    Remove-Variable pwPlain -ErrorAction SilentlyContinue

}

# ---------------------------------------------------------------- 9. Summary
Step 'Summary'
$script:Results | Format-Table -AutoSize -Wrap
$pass = ($script:Results | Where-Object Status -eq 'PASS').Count
$fix  = ($script:Results | Where-Object Status -eq 'FIX').Count
$fail = ($script:Results | Where-Object Status -eq 'FAIL').Count
Write-Host ("PASS {0}   FIX {1}   FAIL {2}" -f $pass, $fix, $fail) -ForegroundColor Cyan
if ($fail -gt 0) {
    Write-Host 'Fix the FAIL rows in order and run this script again. It is safe to re-run.' -ForegroundColor Yellow
    Write-Host ('First failure: {0}' -f $script:Failures[0]) -ForegroundColor Yellow
} else {
    Write-Host 'All checks passed. Commit with: git add -A; git commit -m "day 74: checks green"' -ForegroundColor Green
}