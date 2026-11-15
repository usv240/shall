# Evidence log

Append-only. Written only by `scripts/evidence.mjs`; agent file tools are blocked from this file by a hook.
Each entry records `prev`, the SHA-256 of the file before it. Check the chain with `node scripts/evidence.mjs verify`.

## 2026-11-15T18:01:22.129Z task_completed

- head: a556028
- task: 1
- title: Workspace scaffold, normalization and the Repository_Check
- spec: .kiro/specs/01-rule-pack-format/tasks.md
- prev: a17227b83806f471232b09339ad59241b090e560c83a8526df68880b6a827430

## 2026-11-15T18:01:22.403Z task_completed

- head: a556028
- task: 2
- title: Kiro hooks and the evidence log
- spec: .kiro/specs/01-rule-pack-format/tasks.md
- prev: 85956bb47e61d9f21f0911328e18ba0541c5e2d0f7bd6dd5d873b57ec9db45aa
