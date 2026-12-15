/**
 * src/shared/protocol.js
 * Verified Hydra 10 (SinoWealth) RGB protocol constants and key mapping.
 *
 * Sources (inspected, not guessed):
 * - FahmiMj/Hydra-10-RGB-Control (core.js) - working WebHID implementation
 * - MRtojisan/portronics-hydra-10-SignalRGB-Plugin (zz_Portronics_Hydra10.js)
 * Both agree on VID/PID, report structure, header, and 68-key LED indices.
 */

const PROTOCOL = {
  name: 'Portronics Hydra 10',
  vendorId: 0x258A,
  wiredProductId: 0x010C,
  // 2.4GHz receiver (Compx family) - experimental, separate protocol.
  dongleVendorId: 0x3554,
  dongleProductId: 0xFA09,

  // Wired RGB report (verified)
  reportId: 6,
  reportSize: 519, // bytes total: header(7) + rgb(288) + pad(224)
  header: [0x08, 0x00, 0x00, 0x01, 0x00, 0x7A, 0x01], // 7 bytes
  headerWithId: [0x06, 0x08, 0x00, 0x00, 0x01, 0x00, 0x7A, 0x01], // 8 bytes for output report #0
  ledCount: 96,
  rgbBytes: 96 * 3,
  padBytes: 519 - 7 - (96 * 3), // 224

  // Dongle lighting (experimental, verified by FahmiMj on hardware)
  dongleReportId: 0x13,
  dongleReportSize: 19,
  dongleChunk: 14,
  dongleMaxChunks: 10,
  dongleChunkGapMs: 13,
  dongleCmdLighting: 0x88,

  // Layout
  keyCount: 68,
  layoutName: '68-key (65% style, 5 rows)',
};

// 68 physical keys. Geometry matches the real Hydra 10 68-key layout:
// 5 rows, 15/15/14/14/10 keys. x/w in key-units (1u = standard key).
// ledIndex values are the verified hardware LED indices from the reference plugins.
// colFrac/row are used for spatial effects (rainbow/wave).
const KEY_LAYOUT = [
  // Row 0 (15 keys)
  { id:'esc',    label:'Esc', row:0, x:0,    w:1,    ledIndex:1,  colFrac:0.0286 },
  { id:'1',      label:'1',   row:0, x:1,    w:1,    ledIndex:7,  colFrac:0.0857 },
  { id:'2',      label:'2',   row:0, x:2,    w:1,    ledIndex:13, colFrac:0.1429 },
  { id:'3',      label:'3',   row:0, x:3,    w:1,    ledIndex:19, colFrac:0.2 },
  { id:'4',      label:'4',   row:0, x:4,    w:1,    ledIndex:25, colFrac:0.2571 },
  { id:'5',      label:'5',   row:0, x:5,    w:1,    ledIndex:31, colFrac:0.3143 },
  { id:'6',      label:'6',   row:0, x:6,    w:1,    ledIndex:37, colFrac:0.3714 },
  { id:'7',      label:'7',   row:0, x:7,    w:1,    ledIndex:43, colFrac:0.4286 },
  { id:'8',      label:'8',   row:0, x:8,    w:1,    ledIndex:49, colFrac:0.4857 },
  { id:'9',      label:'9',   row:0, x:9,    w:1,    ledIndex:55, colFrac:0.5429 },
  { id:'0',      label:'0',   row:0, x:10,   w:1,    ledIndex:61, colFrac:0.6 },
  { id:'minus',  label:'-',   row:0, x:11,   w:1,    ledIndex:67, colFrac:0.6571 },
  { id:'equal',  label:'=',   row:0, x:12,   w:1,    ledIndex:73, colFrac:0.7143 },
  { id:'bksp',   label:'Backspace', row:0, x:13, w:2, ledIndex:79, colFrac:0.8 },
  { id:'del',    label:'Del', row:0, x:16.25,w:1,    ledIndex:91, colFrac:0.9571, nav:true },
  // Row 1 (15 keys)
  { id:'tab',    label:'Tab', row:1, x:0,    w:1.5,  ledIndex:2,  colFrac:0.0429 },
  { id:'q',      label:'Q',   row:1, x:1.5,  w:1,    ledIndex:8,  colFrac:0.1143 },
  { id:'w',      label:'W',   row:1, x:2.5,  w:1,    ledIndex:14, colFrac:0.1714 },
  { id:'e',      label:'E',   row:1, x:3.5,  w:1,    ledIndex:20, colFrac:0.2286 },
  { id:'r',      label:'R',   row:1, x:4.5,  w:1,    ledIndex:26, colFrac:0.2857 },
  { id:'t',      label:'T',   row:1, x:5.5,  w:1,    ledIndex:32, colFrac:0.3429 },
  { id:'y',      label:'Y',   row:1, x:6.5,  w:1,    ledIndex:38, colFrac:0.4 },
  { id:'u',      label:'U',   row:1, x:7.5,  w:1,    ledIndex:44, colFrac:0.4571 },
  { id:'i',      label:'I',   row:1, x:8.5,  w:1,    ledIndex:50, colFrac:0.5143 },
  { id:'o',      label:'O',   row:1, x:9.5,  w:1,    ledIndex:56, colFrac:0.5714 },
  { id:'p',      label:'P',   row:1, x:10.5, w:1,    ledIndex:62, colFrac:0.6286 },
  { id:'lbr',    label:'[',   row:1, x:11.5, w:1,    ledIndex:68, colFrac:0.6857 },
  { id:'rbr',    label:']',   row:1, x:12.5, w:1,    ledIndex:74, colFrac:0.7429 },
  { id:'bsls',   label:'\\',  row:1, x:13.5, w:1.5,  ledIndex:80, colFrac:0.8143 },
  { id:'home',   label:'Home',row:1, x:16.25,w:1,    ledIndex:92, colFrac:0.9571, nav:true },
  // Row 2 (14 keys)
  { id:'caps',   label:'Caps',row:2, x:0,    w:1.75, ledIndex:3,  colFrac:0.05 },
  { id:'a',      label:'A',   row:2, x:1.75, w:1,    ledIndex:9,  colFrac:0.1286 },
  { id:'s',      label:'S',   row:2, x:2.75, w:1,    ledIndex:15, colFrac:0.1857 },
  { id:'d',      label:'D',   row:2, x:3.75, w:1,    ledIndex:21, colFrac:0.2429 },
  { id:'f',      label:'F',   row:2, x:4.75, w:1,    ledIndex:27, colFrac:0.3 },
  { id:'g',      label:'G',   row:2, x:5.75, w:1,    ledIndex:33, colFrac:0.3571 },
  { id:'h',      label:'H',   row:2, x:6.75, w:1,    ledIndex:39, colFrac:0.4143 },
  { id:'j',      label:'J',   row:2, x:7.75, w:1,    ledIndex:45, colFrac:0.4714 },
  { id:'k',      label:'K',   row:2, x:8.75, w:1,    ledIndex:51, colFrac:0.5286 },
  { id:'l',      label:'L',   row:2, x:9.75, w:1,    ledIndex:57, colFrac:0.5857 },
  { id:'semi',   label:';',   row:2, x:10.75,w:1,    ledIndex:63, colFrac:0.6429 },
  { id:'apos',   label:"'",   row:2, x:11.75,w:1,    ledIndex:69, colFrac:0.7 },
  { id:'enter',  label:'Enter',row:2,x:12.75,w:2.25, ledIndex:81, colFrac:0.7929 },
  { id:'pgup',   label:'PgUp',row:2, x:16.25,w:1,    ledIndex:93, colFrac:0.9571, nav:true },
  // Row 3 (14 keys)
  { id:'lshift', label:'Shift',row:3,x:0,    w:2.25, ledIndex:4,  colFrac:0.0643 },
  { id:'z',      label:'Z',   row:3, x:2.25, w:1,    ledIndex:10, colFrac:0.1571 },
  { id:'x',      label:'X',   row:3, x:3.25, w:1,    ledIndex:16, colFrac:0.2143 },
  { id:'c',      label:'C',   row:3, x:4.25, w:1,    ledIndex:22, colFrac:0.2714 },
  { id:'v',      label:'V',   row:3, x:5.25, w:1,    ledIndex:28, colFrac:0.3286 },
  { id:'b',      label:'B',   row:3, x:6.25, w:1,    ledIndex:34, colFrac:0.3857 },
  { id:'n',      label:'N',   row:3, x:7.25, w:1,    ledIndex:40, colFrac:0.4429 },
  { id:'m',      label:'M',   row:3, x:8.25, w:1,    ledIndex:46, colFrac:0.5 },
  { id:'comma',  label:',',   row:3, x:9.25, w:1,    ledIndex:52, colFrac:0.5571 },
  { id:'dot',    label:'.',   row:3, x:10.25,w:1,    ledIndex:58, colFrac:0.6143 },
  { id:'slash',  label:'/',   row:3, x:11.25,w:1,    ledIndex:64, colFrac:0.6714 },
  { id:'rshift', label:'Shift',row:3,x:12.25,w:1.75, ledIndex:82, colFrac:0.75 },
  { id:'up',     label:'Up',  row:3, x:15.25,w:1,    ledIndex:88, colFrac:0.9, nav:true },
  { id:'pgdn',   label:'PgDn',row:3, x:16.25,w:1,    ledIndex:94, colFrac:0.9571, nav:true },
  // Row 4 (10 keys)
  { id:'lctrl',  label:'Ctrl',row:4, x:0,    w:1.25, ledIndex:5,  colFrac:0.0357 },
  { id:'lwin',   label:'Win', row:4, x:1.25, w:1.25, ledIndex:11, colFrac:0.1071 },
  { id:'lalt',   label:'Alt', row:4, x:2.5,  w:1.25, ledIndex:17, colFrac:0.1786 },
  { id:'space',  label:'Space',row:4,x:3.75, w:6.25, ledIndex:35, colFrac:0.3929 },
  { id:'ralt',   label:'Alt', row:4, x:10,   w:1.25, ledIndex:53, colFrac:0.6071 },
  { id:'fn',     label:'Fn',  row:4, x:11.25,w:1.25, ledIndex:59, colFrac:0.6786 },
  { id:'rctrl',  label:'Ctrl',row:4, x:12.5, w:1.25, ledIndex:65, colFrac:0.75 },
  { id:'left',   label:'Left',row:4, x:14,   w:1,    ledIndex:83, colFrac:0.8286, nav:true },
  { id:'down',   label:'Down',row:4, x:15.25,w:1,    ledIndex:89, colFrac:0.9, nav:true },
  { id:'right',  label:'Right',row:4,x:16.25,w:1,    ledIndex:95, colFrac:0.9571, nav:true },
];

const LAYOUT_TOTAL_W = 17.5; // key units
const LAYOUT_ROWS = 5;
const ALL_LED_INDICES = Array.from({ length: 96 }, (_, i) => i);
const KEY_LED_INDICES = KEY_LAYOUT.map(k => k.ledIndex);
const KEY_LED_SET = new Set(KEY_LED_INDICES);
const UNMAPPED_LED_INDICES = ALL_LED_INDICES.filter(i => !KEY_LED_SET.has(i));

// Export for browser (renderer) global and for CommonJS if needed.
const HydraProtocol = { PROTOCOL, KEY_LAYOUT, LAYOUT_TOTAL_W, LAYOUT_ROWS, ALL_LED_INDICES, KEY_LED_INDICES, KEY_LED_SET, UNMAPPED_LED_INDICES };
if (typeof window !== 'undefined') window.HydraProtocol = HydraProtocol;
if (typeof module !== 'undefined') module.exports = HydraProtocol;
