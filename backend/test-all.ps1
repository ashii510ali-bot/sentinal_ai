
# ==========================================
# SENTINELAI - COMPLETE BACKEND TEST SCRIPT
# ==========================================

$baseUrl = "http://127.0.0.1:5000/api"
$results = @()
$token = $null
$headers = @{}

# ------------------------------------------
# Helper: Record test result
# ------------------------------------------

function Add-TestResult {
    param(
        [string]$Name,
        [string]$Status,
        [string]$Details = ""
    )

    $script:results += [PSCustomObject]@{
        Test    = $Name
        Status  = $Status
        Details = $Details
    }

    Write-Host "[$Status] $Name - $Details"
}

# ------------------------------------------
# Helper: API request
# ------------------------------------------

function Invoke-Api {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Path,
        $Body = $null,
        [switch]$Auth
    )

    try {
        $params = @{
            Uri         = "$baseUrl$Path"
            Method      = $Method
            ErrorAction = "Stop"
        }

        if ($Auth) {
            $params.Headers = $script:headers
        }

        if ($null -ne $Body) {
            $params.ContentType = "application/json"
            $params.Body = $Body | ConvertTo-Json -Depth 10
        }

        $response = Invoke-RestMethod @params

        Add-TestResult $Name "PASS" "API request successful"

        return $response
    }
    catch {
        $details = $_.ErrorDetails.Message

        if (-not $details) {
            $details = $_.Exception.Message
        }

        Add-TestResult $Name "FAIL" $details

        return $null
    }
}

# ==========================================
# 1. HEALTH CHECK
# ==========================================

Write-Host "`n========== HEALTH CHECK ==========" -ForegroundColor Cyan

$health = Invoke-Api `
    -Name "Backend Health" `
    -Method GET `
    -Path "/health"

# ==========================================
# 2. LOGIN
# ==========================================

Write-Host "`n========== AUTHENTICATION ==========" -ForegroundColor Cyan

$email = Read-Host "Enter your login email"

$securePassword = Read-Host "Enter your password" -AsSecureString
$password = [System.Net.NetworkCredential]::new("", $securePassword).Password

$loginBody = @{
    email    = $email
    password = $password
}

$login = Invoke-Api `
    -Name "User Login" `
    -Method POST `
    -Path "/auth/login" `
    -Body $loginBody

$password = $null
$securePassword = $null
$loginBody = $null

if ($login -and $login.token) {
    $token = $login.token

    $headers = @{
        Authorization = "Bearer $token"
    }

    Add-TestResult "JWT Authentication" "PASS" "Token received"
}
else {
    Add-TestResult "JWT Authentication" "FAIL" "Login token missing"

    Write-Host "`nLogin failed. Remaining protected tests skipped." -ForegroundColor Red

    $results | Format-Table -AutoSize
    return
}

# ==========================================
# 3. PROFILE
# ==========================================

Write-Host "`n========== PROFILE ==========" -ForegroundColor Cyan

Invoke-Api "Get Profile" GET "/auth/profile" -Auth | Out-Null

# ==========================================
# 4. SCAN APIS
# ==========================================

Write-Host "`n========== SCAN TESTS ==========" -ForegroundColor Cyan

$scanTests = @(
    @{
        Name = "URL Scan"
        Body = @{
            scanType = "url"
            scanInput = "http://suspicious-login-example.com/verify-account"
        }
    },
    @{
        Name = "Email Scan"
        Body = @{
            scanType = "email"
            scanInput = "URGENT! Your account will be suspended. Verify your password and OTP immediately: http://fake-bank-login.example.com"
            senderEmail = "security-alert@unknown-example.com"
        }
    },
    @{
        Name = "Message Scan"
        Body = @{
            scanType = "message"
            scanInput = "Congratulations! You won a prize. Send your bank details immediately: http://claim-prize-example.com"
        }
    }
)

foreach ($scanTest in $scanTests) {

    $scan = Invoke-Api `
        -Name $scanTest.Name `
        -Method POST `
        -Path "/scans" `
        -Body $scanTest.Body `
        -Auth

    if ($scan -and $scan.scan.id) {
        Write-Host "Risk: $($scan.scan.risk_level) | Score: $($scan.scan.risk_score)"
    }
}

# ==========================================
# 5. SCAN HISTORY AND DASHBOARD
# ==========================================

Write-Host "`n========== SCAN HISTORY ==========" -ForegroundColor Cyan

Invoke-Api "Scan History" GET "/scans/history" -Auth | Out-Null

Invoke-Api "Dashboard Statistics" GET "/scans/dashboard-stats" -Auth | Out-Null

# ==========================================
# 6. ALERT TESTS
# ==========================================

Write-Host "`n========== ALERT TESTS ==========" -ForegroundColor Cyan

$alerts = Invoke-Api "Get All Alerts" GET "/alerts" -Auth

if ($alerts) {

    # Select an existing alert belonging to the logged-in user.
    $alertItems = @($alerts.alerts)

    if ($alertItems.Count -gt 0) {

        $alertId = $alertItems[0].id

        Invoke-Api `
            "Mark Alert Read" `
            PATCH `
            "/alerts/$alertId/read" `
            -Auth | Out-Null

        Invoke-Api `
            "Resolve Alert" `
            PATCH `
            "/alerts/$alertId/resolve" `
            -Auth | Out-Null
    }
    else {
        Add-TestResult "Single Alert Operations" "SKIP" "No existing alerts"
    }

    Invoke-Api `
        "Mark All Alerts Read" `
        PATCH `
        "/alerts/read-all" `
        -Auth | Out-Null
}

# ==========================================
# 7. AGENT OVERVIEW
# ==========================================

Write-Host "`n========== AI AGENTS ==========" -ForegroundColor Cyan

$overview = Invoke-Api `
    "Agent Overview" `
    GET `
    "/agents/overview" `
    -Auth

# ==========================================
# 8. AGENT RUN HISTORY
# ==========================================

Invoke-Api `
    "Agent History" `
    GET `
    "/agents/history" `
    -Auth | Out-Null

# ==========================================
# 9. SIX AGENTS - SEQUENTIAL TESTING
# ==========================================

$agentTests = @(
    @{
        Name = "Threat Detection Agent"
        Path = "/agents/threat-detection/run"
        Body = @{
            taskType = "threat_analysis"
            taskInput = @{
                description = "Analyze repeated failed login attempts."
                sourceIP = "192.0.2.10"
                failedAttempts = 12
                system = "Test authentication server"
            }
        }
    },
    @{
        Name = "Phishing Detection Agent"
        Path = "/agents/phishing-detection/run"
        Body = @{
            taskType = "phishing_analysis"
            taskInput = @{
                emailContent = "URGENT: Verify your account password immediately."
                sender = "security@example-test.com"
                url = "http://fake-login.example.com"
            }
        }
    },
    @{
        Name = "Incident Response Agent"
        Path = "/agents/incident-response/run"
        Body = @{
            taskType = "incident_assessment"
            taskInput = @{
                incident = "Repeated unauthorized login attempts detected."
                severity = "high"
                affectedSystem = "Test authentication server"
            }
        }
    },
    @{
        Name = "Log Analysis Agent"
        Path = "/agents/log-analysis/run"
        Body = @{
            taskType = "log_analysis"
            taskInput = @{
                logs = "2026-11-15 10:00:01 Failed login from 192.0.2.10`n2026-11-15 10:00:05 Failed login from 192.0.2.10`n2026-11-15 10:00:09 Failed login from 192.0.2.10"
                source = "Test authentication server"
                systemName = "Auth Server"
                timeRange = "Test log sample"
            }
        }
    },
    @{
        Name = "Vulnerability Assessment Agent"
        Path = "/agents/vulnerability-assessment/run"
        Body = @{
            taskType = "vulnerability_assessment"
            taskInput = @{
                target = "Test Web Server"
                scanResults = "HTTP service detected. HTTPS configuration not provided. Security headers not supplied."
                environment = "Test environment"
                scanType = "configuration_review"
                software = "Not specified"
            }
        }
    },
    @{
        Name = "SOC Assistant Agent"
        Path = "/agents/soc-assistant/run"
        Body = @{
            taskType = "soc_assistance"
            taskInput = @{
                question = "What steps should an analyst take after detecting repeated failed login attempts?"
                context = "Test SOC environment"
                topic = "Incident investigation"
            }
        }
    }
)

foreach ($agent in $agentTests) {

    Write-Host "`nRunning $($agent.Name)..." -ForegroundColor Yellow

    $run = Invoke-Api `
        -Name $agent.Name `
        -Method POST `
        -Path $agent.Path `
        -Body $agent.Body `
        -Auth

    if ($run) {
        Write-Host "Agent accepted task. Queue processing may take time."
    }

    # Sequential submission; never start six Ollama calls concurrently.
    Start-Sleep -Seconds 2
}

# ==========================================
# 10. FINAL AGENT HISTORY
# ==========================================

Write-Host "`n========== FINAL AGENT CHECK ==========" -ForegroundColor Cyan

Invoke-Api "Final Agent History" GET "/agents/history" -Auth | Out-Null

Invoke-Api "Final Agent Overview" GET "/agents/overview" -Auth | Out-Null

# ==========================================
# 11. FINAL REPORT
# ==========================================

Write-Host "`n==========================================" -ForegroundColor Cyan
Write-Host "       SENTINELAI BACKEND TEST REPORT"
Write-Host "==========================================" -ForegroundColor Cyan

$results | Format-Table -AutoSize

$passed = @($results | Where-Object Status -eq "PASS").Count
$failed = @($results | Where-Object Status -eq "FAIL").Count
$skipped = @($results | Where-Object Status -eq "SKIP").Count

Write-Host "`nTotal Tests : $($results.Count)"
Write-Host "Passed      : $passed" -ForegroundColor Green
Write-Host "Failed      : $failed" -ForegroundColor Red
Write-Host "Skipped     : $skipped" -ForegroundColor Yellow

Write-Host "`nNote: Agent POST success means task accepted, not necessarily completed."
Write-Host "Check final Agent Overview/History and run details for actual outcomes."

# Save report
$reportPath = Join-Path $PSScriptRoot "backend-test-report.csv"

$results | Export-Csv `
    -Path $reportPath `
    -NoTypeInformation `
    -Encoding UTF8

Write-Host "`nReport saved at: $reportPath" -ForegroundColor Cyan

# ==========================================
# SENTINELAI - COMPLETE BACKEND TEST SCRIPT
# ==========================================

$baseUrl = "http://127.0.0.1:5000/api"
$results = @()
$token = $null
$headers = @{}

# ------------------------------------------
# Helper: Record test result
# ------------------------------------------

function Add-TestResult {
    param(
        [string]$Name,
        [string]$Status,
        [string]$Details = ""
    )

    $script:results += [PSCustomObject]@{
        Test    = $Name
        Status  = $Status
        Details = $Details
    }

    Write-Host "[$Status] $Name - $Details"
}

# ------------------------------------------
# Helper: API request
# ------------------------------------------

function Invoke-Api {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Path,
        $Body = $null,
        [switch]$Auth
    )

    try {
        $params = @{
            Uri         = "$baseUrl$Path"
            Method      = $Method
            ErrorAction = "Stop"
        }

        if ($Auth) {
            $params.Headers = $script:headers
        }

        if ($null -ne $Body) {
            $params.ContentType = "application/json"
            $params.Body = $Body | ConvertTo-Json -Depth 10
        }

        $response = Invoke-RestMethod @params

        Add-TestResult $Name "PASS" "API request successful"

        return $response
    }
    catch {
        $details = $_.ErrorDetails.Message

        if (-not $details) {
            $details = $_.Exception.Message
        }

        Add-TestResult $Name "FAIL" $details

        return $null
    }
}

# ==========================================
# 1. HEALTH CHECK
# ==========================================

Write-Host "`n========== HEALTH CHECK ==========" -ForegroundColor Cyan

$health = Invoke-Api `
    -Name "Backend Health" `
    -Method GET `
    -Path "/health"

# ==========================================
# 2. LOGIN
# ==========================================

Write-Host "`n========== AUTHENTICATION ==========" -ForegroundColor Cyan

$email = Read-Host "Enter your login email"

$securePassword = Read-Host "Enter your password" -AsSecureString
$password = [System.Net.NetworkCredential]::new("", $securePassword).Password

$loginBody = @{
    email    = $email
    password = $password
}

$login = Invoke-Api `
    -Name "User Login" `
    -Method POST `
    -Path "/auth/login" `
    -Body $loginBody

$password = $null
$securePassword = $null
$loginBody = $null

if ($login -and $login.token) {
    $token = $login.token

    $headers = @{
        Authorization = "Bearer $token"
    }

    Add-TestResult "JWT Authentication" "PASS" "Token received"
}
else {
    Add-TestResult "JWT Authentication" "FAIL" "Login token missing"

    Write-Host "`nLogin failed. Remaining protected tests skipped." -ForegroundColor Red

    $results | Format-Table -AutoSize
    return
}

# ==========================================
# 3. PROFILE
# ==========================================

Write-Host "`n========== PROFILE ==========" -ForegroundColor Cyan

Invoke-Api "Get Profile" GET "/auth/profile" -Auth | Out-Null

# ==========================================
# 4. SCAN APIS
# ==========================================

Write-Host "`n========== SCAN TESTS ==========" -ForegroundColor Cyan

$scanTests = @(
    @{
        Name = "URL Scan"
        Body = @{
            scanType = "url"
            scanInput = "http://suspicious-login-example.com/verify-account"
        }
    },
    @{
        Name = "Email Scan"
        Body = @{
            scanType = "email"
            scanInput = "URGENT! Your account will be suspended. Verify your password and OTP immediately: http://fake-bank-login.example.com"
            senderEmail = "security-alert@unknown-example.com"
        }
    },
    @{
        Name = "Message Scan"
        Body = @{
            scanType = "message"
            scanInput = "Congratulations! You won a prize. Send your bank details immediately: http://claim-prize-example.com"
        }
    }
)

foreach ($scanTest in $scanTests) {

    $scan = Invoke-Api `
        -Name $scanTest.Name `
        -Method POST `
        -Path "/scans" `
        -Body $scanTest.Body `
        -Auth

    if ($scan -and $scan.scan.id) {
        Write-Host "Risk: $($scan.scan.risk_level) | Score: $($scan.scan.risk_score)"
    }
}

# ==========================================
# 5. SCAN HISTORY AND DASHBOARD
# ==========================================

Write-Host "`n========== SCAN HISTORY ==========" -ForegroundColor Cyan

Invoke-Api "Scan History" GET "/scans/history" -Auth | Out-Null

Invoke-Api "Dashboard Statistics" GET "/scans/dashboard-stats" -Auth | Out-Null

# ==========================================
# 6. ALERT TESTS
# ==========================================

Write-Host "`n========== ALERT TESTS ==========" -ForegroundColor Cyan

$alerts = Invoke-Api "Get All Alerts" GET "/alerts" -Auth

if ($alerts) {

    # Select an existing alert belonging to the logged-in user.
    $alertItems = @($alerts.alerts)

    if ($alertItems.Count -gt 0) {

        $alertId = $alertItems[0].id

        Invoke-Api `
            "Mark Alert Read" `
            PATCH `
            "/alerts/$alertId/read" `
            -Auth | Out-Null

        Invoke-Api `
            "Resolve Alert" `
            PATCH `
            "/alerts/$alertId/resolve" `
            -Auth | Out-Null
    }
    else {
        Add-TestResult "Single Alert Operations" "SKIP" "No existing alerts"
    }

    Invoke-Api `
        "Mark All Alerts Read" `
        PATCH `
        "/alerts/read-all" `
        -Auth | Out-Null
}

# ==========================================
# 7. AGENT OVERVIEW
# ==========================================

Write-Host "`n========== AI AGENTS ==========" -ForegroundColor Cyan

$overview = Invoke-Api `
    "Agent Overview" `
    GET `
    "/agents/overview" `
    -Auth

# ==========================================
# 8. AGENT RUN HISTORY
# ==========================================

Invoke-Api `
    "Agent History" `
    GET `
    "/agents/history" `
    -Auth | Out-Null

# ==========================================
# 9. SIX AGENTS - SEQUENTIAL TESTING
# ==========================================

$agentTests = @(
    @{
        Name = "Threat Detection Agent"
        Path = "/agents/threat-detection/run"
        Body = @{
            taskType = "threat_analysis"
            taskInput = @{
                description = "Analyze repeated failed login attempts."
                sourceIP = "192.0.2.10"
                failedAttempts = 12
                system = "Test authentication server"
            }
        }
    },
    @{
        Name = "Phishing Detection Agent"
        Path = "/agents/phishing-detection/run"
        Body = @{
            taskType = "phishing_analysis"
            taskInput = @{
                emailContent = "URGENT: Verify your account password immediately."
                sender = "security@example-test.com"
                url = "http://fake-login.example.com"
            }
        }
    },
    @{
        Name = "Incident Response Agent"
        Path = "/agents/incident-response/run"
        Body = @{
            taskType = "incident_assessment"
            taskInput = @{
                incident = "Repeated unauthorized login attempts detected."
                severity = "high"
                affectedSystem = "Test authentication server"
            }
        }
    },
    @{
        Name = "Log Analysis Agent"
        Path = "/agents/log-analysis/run"
        Body = @{
            taskType = "log_analysis"
            taskInput = @{
                logs = "2026-11-15 10:00:01 Failed login from 192.0.2.10`n2026-11-15 10:00:05 Failed login from 192.0.2.10`n2026-11-15 10:00:09 Failed login from 192.0.2.10"
                source = "Test authentication server"
                systemName = "Auth Server"
                timeRange = "Test log sample"
            }
        }
    },
    @{
        Name = "Vulnerability Assessment Agent"
        Path = "/agents/vulnerability-assessment/run"
        Body = @{
            taskType = "vulnerability_assessment"
            taskInput = @{
                target = "Test Web Server"
                scanResults = "HTTP service detected. HTTPS configuration not provided. Security headers not supplied."
                environment = "Test environment"
                scanType = "configuration_review"
                software = "Not specified"
            }
        }
    },
    @{
        Name = "SOC Assistant Agent"
        Path = "/agents/soc-assistant/run"
        Body = @{
            taskType = "soc_assistance"
            taskInput = @{
                question = "What steps should an analyst take after detecting repeated failed login attempts?"
                context = "Test SOC environment"
                topic = "Incident investigation"
            }
        }
    }
)

foreach ($agent in $agentTests) {

    Write-Host "`nRunning $($agent.Name)..." -ForegroundColor Yellow

    $run = Invoke-Api `
        -Name $agent.Name `
        -Method POST `
        -Path $agent.Path `
        -Body $agent.Body `
        -Auth

    if ($run) {
        Write-Host "Agent accepted task. Queue processing may take time."
    }

    # Sequential submission; never start six Ollama calls concurrently.
    Start-Sleep -Seconds 2
}

# ==========================================
# 10. FINAL AGENT HISTORY
# ==========================================

Write-Host "`n========== FINAL AGENT CHECK ==========" -ForegroundColor Cyan

Invoke-Api "Final Agent History" GET "/agents/history" -Auth | Out-Null

Invoke-Api "Final Agent Overview" GET "/agents/overview" -Auth | Out-Null

# ==========================================
# 11. FINAL REPORT
# ==========================================

Write-Host "`n==========================================" -ForegroundColor Cyan
Write-Host "       SENTINELAI BACKEND TEST REPORT"
Write-Host "==========================================" -ForegroundColor Cyan

$results | Format-Table -AutoSize

$passed = @($results | Where-Object Status -eq "PASS").Count
$failed = @($results | Where-Object Status -eq "FAIL").Count
$skipped = @($results | Where-Object Status -eq "SKIP").Count

Write-Host "`nTotal Tests : $($results.Count)"
Write-Host "Passed      : $passed" -ForegroundColor Green
Write-Host "Failed      : $failed" -ForegroundColor Red
Write-Host "Skipped     : $skipped" -ForegroundColor Yellow

Write-Host "`nNote: Agent POST success means task accepted, not necessarily completed."
Write-Host "Check final Agent Overview/History and run details for actual outcomes."

# Save report
$reportPath = Join-Path $PSScriptRoot "backend-test-report.csv"

$results | Export-Csv `
    -Path $reportPath `
    -NoTypeInformation `
    -Encoding UTF8

Write-Host "`nReport saved at: $reportPath" -ForegroundColor Cyan
