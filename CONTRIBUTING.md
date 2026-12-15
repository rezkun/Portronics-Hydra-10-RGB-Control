# Contributing

Thanks for helping improve the Hydra 10 RGB Controller. This project is built around a **verified hardware protocol**, so correctness and safety matter more than adding features quickly.

## Before you start

- Open an issue for large features or protocol changes so the approach can be discussed first.
- Read [`docs/PROTOCOL.md`](docs/PROTOCOL.md) and [`SECURITY.md`](SECURITY.md).
- Do not include secrets, certificates, personal paths or unrelated files in a pull request.
- Hardware test reports are welcome even if you cannot submit code.

## Development setup

```powershell
npm install
npm run verify
npm start
```

For verbose Electron logs:

```powershell
npm run dev
```

## Protocol ground rules

Pull requests will not be accepted if they:

- Invent HID commands, report IDs or packet formats.
- Add blind probing of unknown reports.
- Add firmware read/write/flash behavior.
- Add config or NVRAM writes.
- Enable 2.4 GHz RGB writes without verification on the exact hardware.
- Claim wireless or Bluetooth RGB support without a reproducible hardware test.
- Add telemetry, remote assets or unnecessary network access.

If you are testing a protocol change, document the device, interface, report ID, packet layout and observed result.

## Testing

Run the automated checks before opening a pull request:

```powershell
npm run verify
```

This checks JavaScript syntax and runs protocol regression tests for:

- Device IDs and report sizes.
- The 68-key count and unique LED indices.
- On-screen geometry bounds.

The automated tests do not send USB traffic.

### Manual hardware test

If you have a wired Hydra 10, include this in your pull request:

1. Windows version.
2. Device VID/PID from Diagnostics.
3. Selected report strategy.
4. What you tested (static color, per-key, effects, disconnect/reconnect).
5. Expected result and actual result.
6. Diagnostics log or screenshot if useful.

Do not include private information in screenshots.

## Pull request checklist

- [ ] The change is focused and explained.
- [ ] `npm run verify` passes.
- [ ] No new unverified HID commands or writes were added.
- [ ] README/docs were updated if behavior changed.
- [ ] A hardware test plan is included, or the change is clearly marked as not hardware-tested.
- [ ] No build output, `node_modules`, certificates or personal files are committed.

## Code style

- Vanilla JavaScript, HTML and CSS; no framework build step.
- Two-space indentation.
- Keep the renderer self-contained and compatible with the existing CSP.
- Prefer small, readable functions over clever abstractions.
- Add comments only where the hardware behavior or protocol is non-obvious.
- Avoid new dependencies unless they solve a clear problem and are safe to ship.

## Reporting bugs and security issues

- Functional bugs: use the GitHub issue templates.
- Security issues: follow [`SECURITY.md`](SECURITY.md) and report privately.
- Protocol concerns: open an issue with the exact report and evidence.

## License

By contributing, you agree that your contributions are licensed under the project's MIT license.
