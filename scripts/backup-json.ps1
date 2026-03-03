$ErrorActionPreference = 'SilentlyContinue'

$root = (Get-Location).Path

$files = Get-ChildItem -Recurse -File |
    Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
    ForEach-Object {
        [PSCustomObject]@{
            path = $_.FullName.Substring($root.Length + 1).Replace('\\', '/')
            sizeBytes = $_.Length
            lastWriteTime = $_.LastWriteTime.ToString('o')
        }
    }

$branch = (git rev-parse --abbrev-ref HEAD 2>$null)
if (-not $branch) { $branch = $null }

$commit = (git rev-parse HEAD 2>$null)
if (-not $commit) { $commit = $null }

$status = (git status --short 2>$null)
if (-not $status) { $status = @() }

$backup = [PSCustomObject]@{
    generatedAt = (Get-Date).ToString('o')
    workspace = $root
    totalFiles = $files.Count
    git = [PSCustomObject]@{
        branch = $branch
        commit = $commit
        status = $status
    }
    files = $files
}

$backup | ConvertTo-Json -Depth 6 | Out-File -Encoding UTF8 backup.json

Write-Output 'backup.json criado com sucesso.'