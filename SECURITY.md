# Security Policy

## Supported versions

Security fixes are applied to the latest release on the `main` branch.

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability.

Use GitHub's **Private vulnerability reporting** for this repository if it is enabled. If it is not available, contact the maintainer through the repository's public contact method and ask for a private channel before sharing details.

Please include:

- A description of the issue and its impact.
- Steps to reproduce.
- The affected version and Windows version.
- Any relevant logs or proof of concept.
- Whether the issue can affect the keyboard, local files or the Electron shell.

You can expect an acknowledgement and a status update as the report is investigated. Please allow reasonable time for a fix before public disclosure.

## Security scope

Areas of interest include:

- Unsafe HID writes or device probing.
- Firmware/NVRAM write paths.
- Electron IPC or preload boundary issues.
- Arbitrary file read/write through profile import/export.
- Renderer content injection or CSP bypass.
- Dependency vulnerabilities that affect the shipped app.
- Permission handling for WebHID.

## Built-in safety rules

- Only the verified wired Hydra 10 VID/PID is targeted for RGB writes.
- Only verified report strategies are used.
- No firmware flashing.
- No config/NVRAM writes.
- No blind probing of unknown report IDs.
- No wireless RGB writes in this release.
- No telemetry or remote assets.
- No administrator privileges are required.

## Dependency security

The app is built with Electron and `electron-builder`. Keep dependencies current and review Electron security guidance before adding new privileged APIs.

## Out of scope

- Issues caused by modified builds or third-party forks.
- Problems that require physical access to an already-compromised machine.
- Cosmetic issues without a security impact.
