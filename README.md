# Hydra 10 RGB Controller

A native Windows desktop app for **per-key RGB control** of the **Portronics Hydra 10** (68-key mechanical keyboard, SinoWealth wired USB controller).

Built with Electron and WebHID around the **community-verified wired USB protocol**. No firmware flashing. No invented commands. No telemetry.

![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078D4?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-31-47848F?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-2f6f68?style=flat-square)
![Protocol](https://img.shields.io/badge/protocol-verified%20wired%20USB-2f6f68?style=flat-square)
[![Build](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/actions/workflows/build.yml/badge.svg)](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/rezkun/Portronics-Hydra-10-RGB-Control?style=flat-square)](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/releases/latest)
![Downloads](https://img.shields.io/github/downloads/rezkun/Portronics-Hydra-10-RGB-Control/total?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-welcome-2f6f68?style=flat-square)

![Hydra 10 RGB Controller overview](docs/screenshots/overview-dark.png)

## Highlights

- **68-key virtual keyboard** with click, Ctrl+click multi-select and drag-paint.
- **Per-key colors**, true per-key "no light", and multiple colors per key.
- **24 animated effects** plus Static, My Custom, Per-Key and Off — including Reactive, Ripple, Type Wave, Music Pulse, Matrix and Starlight.
- **My Custom effect editor** with multi-color steps, background, direction, speed, brightness and intensity.
- **Per-key overlay** on top of animated effects.
- **Light and dark UI** with a professional, low-distraction layout.
- **Profiles** saved locally, plus JSON export/import.
- **Diagnostics** for device IDs, HID collections, report strategy and live logs.
- **Safety actions**: Lights Off, Restore Defaults and a verified test pattern.
- **Close-to-tray** behavior so the active effect keeps running.

## Software Preview

The app includes the full virtual keyboard, effect library, per-key tools, custom effect editor and profile manager.

| Main editor (dark) | Effects library |
| --- | --- |
| ![Main editor in dark theme](docs/screenshots/overview-dark.png) | ![Lighting effects library](docs/screenshots/effects-dark.png) |
| **Main editor (light)** | **Per-key editing** |
| ![Main editor in light theme](docs/screenshots/overview-light.png) | ![Per-key RGB editing](docs/screenshots/perkey-dark.png) |
| **Custom effect builder** | **Diagnostics** |
| ![Custom effect builder](docs/screenshots/custom-dark.png) | ![Diagnostics drawer](docs/screenshots/diagnostics-dark.png) |

Screenshots are captured from the current build. The interface supports both light and dark themes.

## Hardware support

| Connection | Status | Notes |
| --- | --- | --- |
| **Wired USB** | Supported | Portronics Hydra 10, VID `0x258A`, PID `0x010C`. Uses the vendor HID interface on usage page `0xFF00`. |
| **2.4 GHz receiver** | Detect only | Compx receiver `0x3554:0xFA09` uses a different chunked protocol. RGB writes are intentionally disabled. |
| **Bluetooth** | Not supported | No verified Bluetooth RGB protocol for this device. No Bluetooth writes are attempted. |
| **Firmware update** | Never | This app does not read, write or flash firmware. |

> This project targets the **wired** keyboard. It will not claim wireless RGB support without hardware verification.

## Safety and honesty

This is an unofficial community project. It is not affiliated with Portronics.

- Only communicates with the verified Hydra 10 wired VID/PID.
- Only uses report strategies documented by two independent community projects:
  - Feature report `#6`, 519 bytes.
  - Output report `#0`, 520 bytes, as a fallback.
- Never blindly probes unknown report IDs.
- Never sends the dongle config/NVRAM command.
- Handles disconnects gracefully and keeps the UI responsive.
- Does not require administrator privileges.
- Does not send telemetry or make network requests.

The wired protocol and key map are community-verified. The app is still improved through real-hardware testing, so bug reports from Hydra 10 owners are especially valuable.

## Download

| Build | Link | Notes |
| --- | --- | --- |
| **Portable** | [Download latest portable EXE](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/releases/latest) | No installer, no administrator rights. |
| **Installer** | [Download latest setup EXE](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/releases/latest) | Adds Start Menu and desktop shortcuts. |

Both builds are unsigned, so Windows SmartScreen may show a warning. Choose **More info → Run anyway** only if you downloaded the file from this repository.

See the [changelog](CHANGELOG.md) and [all releases](https://github.com/rezkun/Portronics-Hydra-10-RGB-Control/releases) for version history.

If you are building from source, follow the quick start below.

## Quick start

### Requirements

- Windows 10 or Windows 11
- Node.js 18+ (Node 20 LTS recommended)
- npm 9+
- A Portronics Hydra 10 connected with a **USB cable**

### Run from source

```powershell
npm install
npm start
```

For verbose Electron logs:

```powershell
npm run dev
```

### Connect

1. Plug in the keyboard using USB.
2. Click **Connect Keyboard**.
3. Pick the Hydra 10 device in the chooser.
4. Choose a color or effect. Changes are applied live.

If nothing lights up, open **Diagnostics** and check the detected device and report strategy. Use **Run Test Pattern** to send the verified safe pattern.

## Build a Windows executable

```powershell
npm run dist:portable
```

The portable executable is written to:

```text
release/Hydra 10 RGB Controller-<version>-x64-Portable.exe
```

To build the NSIS installer and portable executable together:

```powershell
npm run dist
```

That produces:

```text
release/Hydra 10 RGB Controller-<version>-x64-Setup.exe
release/Hydra 10 RGB Controller-<version>-x64-Portable.exe
```

Builds are currently unsigned and use the default Electron icon. This avoids requiring a code-signing certificate or administrator privileges. For distribution, add your own certificate and remove `"signAndEditExecutable": false` from `package.json`.

## Tests and checks

```powershell
npm run verify
```

This runs:

- JavaScript syntax checks for the main process, preload, protocol, UI and effect engine.
- Protocol regression tests for report geometry, device IDs, key count and LED mapping.

The tests do not send USB traffic.

## How it works

```text
src/
  main/
    main.js              Electron window, tray, HID permissions, file dialogs
    preload.js           Minimal IPC bridge for import/export and window controls
  shared/
    protocol.js          Verified HID constants, 68-key layout and LED map
  renderer/
    index.html           Application shell
    styles/app.css       Light/dark desktop UI
    scripts/
      icons.js           Inline line-icon set, no remote assets
      engine.js          WebHID transport, frame builder and effects engine
      app.js             UI state, profiles, custom effects and diagnostics
tests/
  protocol.test.js       Regression tests for the verified protocol contract
docs/
  PROTOCOL.md            Protocol notes, references and safety rules
```

### Transport flow

1. WebHID opens the vendor-defined HID collection.
2. The app selects the first verified report strategy advertised by the device.
3. The effects engine builds a 96-slot RGB frame.
4. Only the 68 mapped keys are painted; the remaining slots stay black.
5. Frames are sent through the verified feature/output report.

See [`docs/PROTOCOL.md`](docs/PROTOCOL.md) for packet layout, LED indices and source references.

## Verified protocol summary

- **Device:** Portronics Hydra 10, wired USB
- **VID/PID:** `0x258A:0x010C`
- **Controller family:** SinoWealth
- **Feature report:** `#6`, 519 bytes
- **Header:** `08 00 00 01 00 7A 01`
- **Payload:** 96 RGB slots (288 bytes), followed by zero padding
- **Mapped keys:** 68 physical keys, defined in `src/shared/protocol.js`

No firmware, config or wireless commands are used.

## Known limitations

- 2.4 GHz RGB writes are disabled until verified on the exact receiver.
- Bluetooth RGB control is not supported.
- Reactive typing is an app-level effect; it is not a firmware-level reactive mode.
- The keyboard firmware exposes 96 LED slots, but only 68 map to physical keys.
- CI cannot test physical USB hardware. Hardware reports are welcome.

## Contributing

Contributions are welcome, especially:

- Real-hardware test reports for the wired Hydra 10.
- Protocol verification for the 2.4 GHz receiver.
- UI/accessibility improvements.
- Bug fixes and code cleanup.

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request. Please follow the [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) and report security issues privately as described in [`SECURITY.md`](SECURITY.md).

### Ground rules

- Do not add unverified HID commands or packet formats.
- Do not add firmware flashing, NVRAM writes or blind probing.
- Keep wireless writes disabled unless verified on real hardware.
- Include a clear test plan in pull requests.
- Keep changes focused and documented.

## Changelog

See [`CHANGELOG.md`](CHANGELOG.md) for release notes.

## Roadmap

- More real-hardware validation and compatibility reports.
- Optional installer metadata and signed release builds.
- Profile thumbnails and keyboard layout variants.
- Accessibility and keyboard-navigation improvements.
- Verified 2.4 GHz support, only after hardware validation.

## Credits and references

This project would not exist without the community reverse-engineering work:

- [FahmiMj/Hydra-10-RGB-Control](https://github.com/FahmiMj/Hydra-10-RGB-Control) - WebHID/Electron reference and protocol notes.
- [MRtojisan/portronics-hydra-10-SignalRGB-Plugin](https://github.com/MRtojisan/portronics-hydra-10-SignalRGB-Plugin) - SignalRGB plugin confirming device IDs, report format and LED mapping.
- [Lucide](https://lucide.dev) - line-icon style used by the inline UI icon set.

See [`NOTICE.md`](NOTICE.md) for third-party notices.

## License

MIT. See [`LICENSE`](LICENSE).

The Portronics and Hydra 10 names belong to their respective owners. This is an independent, unofficial tool.
