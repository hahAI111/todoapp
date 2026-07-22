Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Fullstack-Lab Environment Check" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

$ready = 0
$total = 0

function Check-Cmd {
    param([string]$Name, [string]$Cmd, [bool]$Required = $true)
    $script:total++
    $padded = $Name.PadRight(14)
    Write-Host "[$padded] " -NoNewline
    try {
        $out = Invoke-Expression $Cmd 2>$null
        if ($LASTEXITCODE -eq 0 -and $out) {
            $line = ($out | Select-Object -First 1).ToString().Trim()
            Write-Host "OK   " -ForegroundColor Green -NoNewline
            Write-Host $line
            $script:ready++
            return $true
        }
        throw "not found"
    } catch {
        if ($Required) {
            Write-Host "MISS " -ForegroundColor Red -NoNewline
            Write-Host "(required)"
        } else {
            Write-Host "MISS " -ForegroundColor Yellow -NoNewline
            Write-Host "(optional)"
        }
        return $false
    }
}

Write-Host "--- Local run needs ---" -ForegroundColor Yellow
$dockerOK = Check-Cmd "Docker" "docker --version" $true
Check-Cmd "DockerCompose" "docker compose version" $true

if ($dockerOK) {
    Write-Host "                 Testing docker engine..." -NoNewline
    $r = docker ps 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host " OK, engine running" -ForegroundColor Green
    } else {
        Write-Host " ENGINE NOT RUNNING" -ForegroundColor Red
        Write-Host "                 --> Start Docker Desktop and wait for whale icon to be steady" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "--- Code dev needs (optional) ---" -ForegroundColor Yellow
Check-Cmd "Node.js" "node --version" $false
Check-Cmd "npm" "npm --version" $false
Check-Cmd "Git" "git --version" $true

Write-Host ""
Write-Host "--- AKS deploy needs ---" -ForegroundColor Yellow
Check-Cmd "Azure CLI" "az --version" $true
Check-Cmd "kubectl" "kubectl version --client=true" $true
Check-Cmd "helm" "helm version --short" $false

Write-Host ""
Write-Host "--- Azure account ---" -ForegroundColor Yellow
$total++
$acctJson = az account show 2>$null
if ($LASTEXITCODE -eq 0 -and $acctJson) {
    $acct = $acctJson | ConvertFrom-Json
    Write-Host "[Azure login   ] OK   " -ForegroundColor Green -NoNewline
    Write-Host "$($acct.name)  ($($acct.user.name))"
    $ready++
} else {
    Write-Host "[Azure login   ] MISS " -ForegroundColor Red -NoNewline
    Write-Host "run:  az login"
}

Write-Host ""
Write-Host "--- Project files ---" -ForegroundColor Yellow
$root = $PSScriptRoot
if (-not $root) { $root = (Get-Location).Path }
$files = @(
    "docker-compose.yml",
    "todo-backend\Dockerfile",
    "todo-backend\src\server.ts",
    "todo-frontend\Dockerfile",
    "todo-frontend\src\App.tsx",
    "k8s\05-backend-deployment.yaml"
)
foreach ($f in $files) {
    $total++
    $path = Join-Path $root $f
    $padded = $f.PadRight(40)
    if (Test-Path $path) {
        Write-Host "[$padded] " -NoNewline
        Write-Host "OK" -ForegroundColor Green
        $ready++
    } else {
        Write-Host "[$padded] " -NoNewline
        Write-Host "MISS" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Result: $ready / $total ready" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

if ($ready -eq $total) {
    Write-Host "All set. Next:" -ForegroundColor Green
    Write-Host "  docker compose up --build" -ForegroundColor Yellow
} else {
    Write-Host "Install missing tools first:" -ForegroundColor Yellow
    Write-Host "  Docker Desktop:  https://www.docker.com/products/docker-desktop/"
    Write-Host "  Node.js:         winget install OpenJS.NodeJS.LTS"
    Write-Host "  Azure CLI:       winget install Microsoft.AzureCLI"
    Write-Host "  kubectl:         winget install Kubernetes.kubectl"
    Write-Host "  helm:            winget install Helm.Helm"
    Write-Host "  Git:             winget install Git.Git"
    Write-Host "  Azure login:     az login"
}
Write-Host ""
