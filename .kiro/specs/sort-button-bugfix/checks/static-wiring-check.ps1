# Static wiring check for the sort button bugfix spec (Task 1 / Task 3.2).
# Node-free, library-free: pure text search over js/app.js.
#
# Property 1: Bug Condition - Sort Button Reverses Task Order
# Validates: Requirements 1.1, 1.2, 1.3, 1.4 (exploration) and 2.1-2.4 (after fix).
#
# Asserts that js/app.js attaches a click listener to each wired control,
# including #task-sort. On UNFIXED code the task-sort assertion fails,
# which confirms the bug condition (no click listener on #task-sort).
# On FIXED code every assertion passes.

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot   # .../sort-button-bugfix
$repo = Resolve-Path (Join-Path $root '..\..\..') | Select-Object -ExpandProperty Path
$appJs = Join-Path $repo 'js\app.js'

if (-not (Test-Path $appJs)) {
  Write-Output "FATAL: js/app.js not found at $appJs"
  exit 2
}

$source = Get-Content -Raw -Path $appJs

# Controls that init() must wire with a click listener. task-sort is the
# subject of the bug condition; the others prove the check detects wiring.
$requiredClickIds = @(
  'theme-toggle',
  'timer-start',
  'timer-stop',
  'timer-reset',
  'task-add',
  'task-sort',
  'link-add'
)

$failures = @()
$records = @()

foreach ($id in $requiredClickIds) {
  # Pattern: getElementById('<id>') ... addEventListener('click', ...) nearby.
  $pattern = "getElementById\('$id'\)[\s\S]{0,200}?addEventListener\(\s*'click'"
  $matchesFound = [regex]::Matches($source, $pattern).Count
  if ($matchesFound -gt 0) {
    $records += "PASS  click wiring present for '$id' ($matchesFound binding(s))"
  } else {
    $records += "FAIL  no click listener binding found for '$id'"
    $failures += $id
  }
}

# Extra evidence: show every addEventListener call site in init() scope.
$listenerSites = [regex]::Matches($source, "getElementById\('([^']+)'\)[\s\S]{0,200}?addEventListener\('([a-zA-Z]+)'") |
  ForEach-Object { "$($_.Groups[1].Value) ($($_.Groups[2].Value))" }

$records | ForEach-Object { Write-Output $_ }
Write-Output ''
Write-Output "All addEventListener call sites reached by this pattern:"
$listenerSites | ForEach-Object { Write-Output "  - $_" }
Write-Output ''
Write-Output ("Total getElementById occurrences for 'task-sort' in js/app.js: " +
  ([regex]::Matches($source, "getElementById\('task-sort'\)").Count))

if ($failures.Count -gt 0) {
  Write-Output ("RESULT: FAIL - missing click wiring for: " + ($failures -join ', '))
  exit 1
}

Write-Output 'RESULT: PASS - every required control, including task-sort, has a click listener binding.'
exit 0
