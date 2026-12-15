# Hydra 10 RGB Protocol (Verified Notes)

This document summarizes the **verified** USB HID protocol details used by this project.
It is based on inspection of two public reference implementations (not guesswork):

1. **FahmiMj/Hydra-10-RGB-Control** (MIT)  
   - `core.js` / README describe the working WebHID implementation.  
   - Repo: https://github.com/FahmiMj/Hydra-10-RGB-Control

2. **MRtojisan/portronics-hydra-10-SignalRGB-Plugin** (MIT)  
   - `zz_Portronics_Hydra10.js` SignalRGB plugin confirms VID/PID, report structure, and 68-key LED indices.  
   - Repo: https://github.com/MRtojisan/portronics-hydra-10-SignalRGB-Plugin

## Wired USB (supported target)

- **Vendor ID (VID):** `0x258A` (SinoWealth)
- **Product ID (PID):** `0x010C` (Portronics Hydra 10, wired)
- **Interface:** Vendor usage page `0xFF00` (vendor-defined). This is the RGB control interface.
- **USB mode:** Wired USB cable (required for this app's RGB control)

### RGB report (verified)

Both references agree on this structure:

- **Report ID:** `0x06` (6)
- **Total report size:** `519` bytes
- **Header (7 bytes):** `08 00 00 01 00 7A 01`
- **RGB payload:** `96 LED slots * 3 bytes = 288 bytes` in **R, G, B** order per slot
- **Padding:** remaining bytes zeroed (`519 - 7 - 288 = 224` bytes)

So the packet is:

```
Offset  Size  Value
0x00    1     0x08
0x01    1     0x00
0x02    1     0x00
0x03    1     0x01
0x04    1     0x00
0x05    1     0x7A
0x06    1     0x01
0x07    288   RGB data for 96 LED slots (R,G,B repeating)
0x127   224   0x00 padding
Total         519 bytes
```

### Transport strategy (verified)

Reference implementation (FahmiMj) supports:
- **Feature report**: `sendFeatureReport(6, 519-byte packet)`
- **Output report #0** fallback: 520-byte payload with 8-byte prefix `06 08 00 00 01 00 7A 01` followed by the same RGB+padding body.

This app uses only these two verified strategies and only when the HID descriptor advertises them.

### Key -> LED index mapping (verified, 68 keys)

The 68 physical keys map to the following LED indices (from both references):

Row 0 (15): Esc=1, 1=7, 2=13, 3=19, 4=25, 5=31, 6=37, 7=43, 8=49, 9=55, 0=61, -=67, ==73, Backspace=79, Del=91  
Row 1 (15): Tab=2, Q=8, W=14, E=20, R=26, T=32, Y=38, U=44, I=50, O=56, P=62, [=68, ]=74, \=80, Home=92  
Row 2 (14): Caps=3, A=9, S=15, D=21, F=27, G=33, H=39, J=45, K=51, L=57, ;=63, '=69, Enter=81, PgUp=93  
Row 3 (14): LShift=4, Z=10, X=16, C=22, V=28, B=34, N=40, M=46, ,=52, .=58, /=64, RShift=82, Up=88, PgDn=94  
Row 4 (10): LCtrl=5, LWin=11, LAlt=17, Space=35, RAlt=53, Fn=59, RCtrl=65, Left=83, Down=89, Right=95

The full mapping (including on-screen geometry) is defined in `src/shared/protocol.js`.

Unmapped LED slots (out of 0..95) are kept at `00 00 00`.

## 2.4 GHz receiver (experimental / NOT enabled for writes in this app)

FahmiMj's project documents a Compx 2.4GHz receiver protocol (hardware-verified by that project):

- **Receiver VID/PID:** `0x3554:0xFA09` (Compx)
- **Interface:** vendor usage page `0xFF02` (report channel)
- **Output report:** ID `0x13` (19-byte payload / 20 bytes on wire)
- **Command:** `0x88` (lighting only) - **config command `0x04` must never be sent** (writes NVRAM)
- **Chunked frame:** 14 payload bytes per chunk, checksum = `sum(reportId + bytes0..17) & 0xFF`

This build **detects but does not write** to the dongle. Reason: wireless control is transport-sensitive and should only be enabled after explicit verification on the exact hardware. The wired USB path is the supported target.

## Bluetooth

No verified Bluetooth RGB protocol is available. WebHID is not used for Bluetooth RGB control on this device. This app does not attempt Bluetooth RGB writes.

## Safety rules followed by this app

- No invented commands.
- No firmware flashing.
- No config/NVRAM writes.
- Only verified wired report IDs/sizes are written.
- No blind probing of unknown reports.
- Disconnects handled gracefully; "Restore Defaults" sends an all-off frame.
