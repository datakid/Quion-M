# Signing releases

Checked 2027-01-01. Prices and eligibility change; check the provider before paying.

Never paste a certificate, password or token into a chat or a file. Add them in the repository under Settings > Secrets and variables > Actions.

## Windows

| Option | Cost | Publisher shown | Conditions |
|---|---|---|---|
| SignPath Foundation | free | SignPath Foundation | an OSI licence in the repo (there is none today), a "Code signing policy" section in the README, multi-factor login, manual approval per release. Needs its own workflow step, added after approval. |
| Certificate from an authority, with cloud signing | paid yearly | your name | identity check. Works with the hook below. |
| Azure Artifact Signing | monthly | your name | individuals only in the US and Canada. |

The hook: set the variable `WINDOWS_SIGN_COMMAND` to the provider's signing command with `%1` where the file goes (if the program path contains spaces, use the JSON form `{"cmd": "C:\\path with spaces\\tool.exe", "args": ["sign", "%1"]}`), and put its credential in the secret `WINDOWS_SIGN_SECRET` (the command reads it from the environment). The build then signs the app and installer and fails if the signature is not valid.

## macOS

Needs the Apple Developer Program (99 US dollars a year) and a "Developer ID Application" certificate. Add the secrets `APPLE_CERTIFICATE` (the .p12 as base64), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD` (app-specific) and `APPLE_TEAM_ID`. The build signs and notarizes when they exist; without them it signs ad hoc, which identifies nobody.
