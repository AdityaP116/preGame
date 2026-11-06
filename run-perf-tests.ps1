# Performance isolation test runner
# Runs Lighthouse with SwiftShader for each perf flag variant

$baseUrl = "http://localhost:4173/"
$chromeFlags = "--headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox"
$outDir = ".\lh-perf-tests"

# Create output directory
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# Test variants: flag name -> perf param
$variants = @(
    @{ name = "baseline";      perf = "" },
    @{ name = "no-particles";  perf = "no-particles" },
    @{ name = "no-dice";       perf = "no-dice" },
    @{ name = "no-cards";      perf = "no-cards" },
    @{ name = "no-logo";       perf = "no-logo" },
    @{ name = "no-lighting";   perf = "no-lighting" },
    @{ name = "no-environment"; perf = "no-environment" },
    @{ name = "no-money";      perf = "no-money" },
    @{ name = "no-atmosphere"; perf = "no-atmosphere" },
    @{ name = "no-fog";        perf = "no-fog" },
    @{ name = "no-warmup";     perf = "no-warmup" },
    @{ name = "half-dpr";      perf = "half-dpr" },
    @{ name = "no-antialias";  perf = "no-antialias" },
    @{ name = "all-off";       perf = "no-particles,no-dice,no-cards,no-logo,no-money,no-atmosphere,no-fog,no-environment" }
)

$results = @()

foreach ($v in $variants) {
    $name = $v.name
    $url = if ($v.perf -eq "") { $baseUrl } else { "${baseUrl}?perf=$($v.perf)" }
    $outPath = "$outDir\lh-$name.json"
    
    Write-Host "=== Running: $name ($url) ==="
    
    $start = Get-Date
    & npx lighthouse $url --output=json --output-path=$outPath --only-categories=performance --chrome-flags="$chromeFlags" --form-factor=mobile --screenEmulation.mobile=true --throttling.cpuSlowdownMultiplier=1 2>&1 | Out-Null
    $elapsed = ((Get-Date) - $start).TotalSeconds
    
    if (Test-Path $outPath) {
        $lh = Get-Content $outPath | ConvertFrom-Json
        $score = [math]::Round($lh.categories.performance.score * 100)
        $mw = $lh.audits.'mainthread-work-breakdown'
        $totalMT = $mw.displayValue
        $other = 0
        foreach ($item in $mw.details.items) {
            if ($item.groupLabel -eq "Other") { $other = [math]::Round($item.duration) }
        }
        $tbt = $lh.audits.'total-blocking-time'.numericValue
        $lcp = $lh.audits.'largest-contentful-paint'.numericValue
        
        $result = [PSCustomObject]@{
            Variant = $name
            Score = $score
            OtherMs = $other
            TBTms = [math]::Round($tbt)
            LCPms = [math]::Round($lcp)
            RunSec = [math]::Round($elapsed, 1)
        }
        $results += $result
        Write-Host "  Score=$score, Other=${other}ms, TBT=${tbt}ms, LCP=${lcp}ms (${elapsed}s)"
    } else {
        Write-Host "  FAILED - no output file"
    }
    
    Write-Host ""
}

Write-Host "`n=== RESULTS TABLE ==="
$results | Format-Table -AutoSize

# Save results to CSV
$results | Export-Csv -Path "$outDir\results.csv" -NoTypeInformation
Write-Host "`nResults saved to $outDir\results.csv"

