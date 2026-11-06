# Acceptance test runner for perf/smoke-lighting branch
# Usage: .\acceptance-test.ps1 [-Mode baseline|test|lighthouse]
param(
    [string]$Mode = "test"
)

$outDir = ".\acceptance-tests"
$chromeFlags = "--headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox"
$baseUrl = "http://localhost:4173/"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
New-Item -ItemType Directory -Force -Path "$outDir\$Mode" | Out-Null

function Run-Lighthouse {
    param([string]$Label)
    $results = @()
    for ($i = 0; $i -lt 3; $i++) {
        $outPath = "$outDir\lh-${Label}-${i}.json"
        Write-Host "  Lighthouse run $($i+1)/3..."
        npx lighthouse $baseUrl --output=json --output-path=$outPath --only-categories=performance --chrome-flags="$chromeFlags" --form-factor=mobile --screenEmulation.mobile=true --throttling.cpuSlowdownMultiplier=1 2>&1 | Out-Null
        if (Test-Path $outPath) {
            $lh = Get-Content $outPath | ConvertFrom-Json
            $score = [math]::Round($lh.categories.performance.score * 100)
            $other = 0
            foreach ($item in $lh.audits.'mainthread-work-breakdown'.details.items) {
                if ($item.groupLabel -eq "Other") { $other = [math]::Round($item.duration) }
            }
            $tbt = [math]::Round($lh.audits.'total-blocking-time'.numericValue)
            $lcp = [math]::Round($lh.audits.'largest-contentful-paint'.numericValue)
            $results += [PSCustomObject]@{ Score=$score; Other=$other; TBT=$tbt; LCP=$lcp }
            Write-Host "    Score=$score Other=${other}ms TBT=${tbt}ms LCP=${lcp}ms"
        }
    }
    # Median by Other
    $sorted = $results | Sort-Object Other
    $median = $sorted[[math]::Floor($sorted.Count / 2)]
    Write-Host "  MEDIAN: Score=$($median.Score) Other=$($median.Other)ms TBT=$($median.TBT)ms LCP=$($median.LCP)ms"
    $median | ConvertTo-Json | Set-Content "$outDir\lh-${Label}-median.json"
    return $median
}

if ($Mode -eq "lighthouse" -or $Mode -eq "test" -or $Mode -eq "baseline") {
    Write-Host "=== Running SwiftShader Lighthouse x3 ($Mode) ==="
    $result = Run-Lighthouse -Label $Mode
    Write-Host "`nResults saved to $outDir\lh-${Mode}-median.json"
}

# Type check and build
Write-Host "`n=== TypeScript Check ==="
npx tsc --noEmit 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "TSC FAILED" -ForegroundColor Red
    exit 1
}
Write-Host "TSC PASS" -ForegroundColor Green

Write-Host "`n=== Build ==="
npm run build 2>&1 | Select-Object -Last 5
if ($LASTEXITCODE -ne 0) {
    Write-Host "BUILD FAILED" -ForegroundColor Red
    exit 1
}
Write-Host "BUILD PASS" -ForegroundColor Green

