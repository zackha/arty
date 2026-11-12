const { screen } = require("electron");
const koffi = require("koffi");

// Real input on Windows through user32's SendInput, as from a mouse and keyboard: the pointer anywhere on a display,
// its buttons and wheel, keys with their modifiers, and text typed as characters whatever the keyboard's layout.
// main.cjs loads it once screen control is first allowed. @koromix/koffi-win32-x64 is koffi's Windows binary, listed in
// package.json so a Windows build made on a Mac ships it; the two stay at the same version.
const user32 = koffi.load("user32.dll");
// INPUT's union needs only its largest member, MOUSEINPUT, for the size Windows expects.
const MOUSEINPUT = koffi.struct("MOUSEINPUT", { dx: "int32", dy: "int32", mouseData: "uint32", dwFlags: "uint32", time: "uint32", dwExtraInfo: "uintptr" });
const KEYBDINPUT = koffi.struct("KEYBDINPUT", { wVk: "uint16", wScan: "uint16", dwFlags: "uint32", time: "uint32", dwExtraInfo: "uintptr" });
const INPUT = koffi.struct("INPUT", { type: "uint32", u: koffi.union("INPUT_UNION", { mi: MOUSEINPUT, ki: KEYBDINPUT }) });
const SendInput = user32.func("uint32 SendInput(uint32 count, _In_ INPUT *inputs, int size)");
const MapVirtualKeyW = user32.func("uint32 MapVirtualKeyW(uint32 code, uint32 type)");
const VkKeyScanW = user32.func("int16 VkKeyScanW(uint16 char)");

const INPUT_MOUSE = 0;
const INPUT_KEYBOARD = 1;
const MOUSEEVENTF_MOVE = 0x0001;
const MOUSEEVENTF_WHEEL = 0x0800;
const MOUSEEVENTF_HWHEEL = 0x1000;
const MOUSEEVENTF_VIRTUALDESK = 0x4000;
const MOUSEEVENTF_ABSOLUTE = 0x8000;
const KEYEVENTF_EXTENDEDKEY = 0x0001;
const KEYEVENTF_KEYUP = 0x0002;
const KEYEVENTF_UNICODE = 0x0004;
const MAPVK_VK_TO_VSC = 0;
// MOUSEEVENTF_*DOWN and *UP for each button.
const BUTTONS = { left: [0x0002, 0x0004], right: [0x0008, 0x0010], middle: [0x0020, 0x0040] };
// Browsers scroll 100 px for a wheel notch, which Windows counts as 120 (WHEEL_DELTA).
const WHEEL_UNITS_PER_PX = 120 / 100;
// The virtual-key codes of the DOM keys (KeyboardEvent.key) that may be pressed by name.
const KEYS = {
  Backspace: 0x08,
  Tab: 0x09,
  Enter: 0x0d,
  Escape: 0x1b,
  " ": 0x20,
  PageUp: 0x21,
  PageDown: 0x22,
  End: 0x23,
  Home: 0x24,
  ArrowLeft: 0x25,
  ArrowUp: 0x26,
  ArrowRight: 0x27,
  ArrowDown: 0x28,
  Insert: 0x2d,
  Delete: 0x2e,
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 0x70 + i])),
};
// Keys that sit apart from the main block, which Windows tells from their numeric keypad twins by this flag.
const EXTENDED_KEYS = new Set([0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2d, 0x2e]);
const MODIFIERS = { shift: 0x10, control: 0x11, alt: 0x12 };

const send = (inputs) => SendInput(inputs.length, inputs, koffi.sizeof(INPUT));
const mouse = (dwFlags, dx = 0, dy = 0, mouseData = 0) => ({ type: INPUT_MOUSE, u: { mi: { dx, dy, mouseData, dwFlags, time: 0, dwExtraInfo: 0 } } });
const keyboard = (wVk, wScan, dwFlags) => ({ type: INPUT_KEYBOARD, u: { ki: { wVk, wScan, dwFlags, time: 0, dwExtraInfo: 0 } } });
// With its scan code too, which some apps read instead.
const virtualKey = (vk, down) => keyboard(vk, MapVirtualKeyW(vk, MAPVK_VK_TO_VSC), (EXTENDED_KEYS.has(vk) ? KEYEVENTF_EXTENDEDKEY : 0) | (down ? 0 : KEYEVENTF_KEYUP));

// A named key, or a printable ASCII one where this keyboard's layout has it (the C of Ctrl+C); null for anything else.
function keyCode(key) {
  if (Object.hasOwn(KEYS, key)) return KEYS[key];
  if (!/^[\x21-\x7e]$/.test(key)) return null;
  const scan = VkKeyScanW(key.charCodeAt(0));
  return scan === -1 ? null : scan & 0xff;
}

// x and y run from 0 to 1 across the display. SendInput's absolute moves run from 0 to 65535 across the virtual desktop,
// all displays together, in physical pixels where Electron counts DIPs.
exports.move = (display, x, y) => {
  const target = screen.dipToScreenRect(null, display.bounds);
  const desktop = screen.getAllDisplays().map((each) => screen.dipToScreenRect(null, each.bounds));
  const left = Math.min(...desktop.map((rect) => rect.x));
  const top = Math.min(...desktop.map((rect) => rect.y));
  const width = Math.max(...desktop.map((rect) => rect.x + rect.width)) - left;
  const height = Math.max(...desktop.map((rect) => rect.y + rect.height)) - top;
  const pointX = target.x + x * (target.width - 1);
  const pointY = target.y + y * (target.height - 1);
  const flags = MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK;
  send([mouse(flags, Math.round(((pointX - left) * 65535) / (width - 1)), Math.round(((pointY - top) * 65535) / (height - 1)))]);
};

// false for a button there isn't.
exports.button = (name, down) => {
  if (!Object.hasOwn(BUTTONS, name)) return false;
  send([mouse(BUTTONS[name][down ? 0 : 1])]);
  return true;
};

// The browser's pixels go down and right; Windows' wheel units go up and right. What doesn't make a whole unit is kept
// for the next turn, so a trackpad's small steps still add up.
const wheelRest = { x: 0, y: 0 };
exports.wheel = (dx, dy) => {
  wheelRest.y -= dy * WHEEL_UNITS_PER_PX;
  wheelRest.x += dx * WHEEL_UNITS_PER_PX;
  const vertical = Math.trunc(wheelRest.y);
  const horizontal = Math.trunc(wheelRest.x);
  wheelRest.y -= vertical;
  wheelRest.x -= horizontal;
  const inputs = [vertical && mouse(MOUSEEVENTF_WHEEL, 0, 0, vertical >>> 0), horizontal && mouse(MOUSEEVENTF_HWHEEL, 0, 0, horizontal >>> 0)].filter(Boolean);
  if (inputs.length) send(inputs);
};

// Presses a key with its modifiers, or lets go of both; false for a key or modifier there isn't.
exports.key = (key, mods, down) => {
  const vk = keyCode(key);
  const modifiers = mods.map((mod) => (Object.hasOwn(MODIFIERS, mod) ? virtualKey(MODIFIERS[mod], down) : null));
  if (vk === null || modifiers.includes(null)) return false;
  send(down ? [...modifiers, virtualKey(vk, true)] : [virtualKey(vk, false), ...modifiers.reverse()]);
  return true;
};

// Each UTF-16 unit pressed and let go of as a character of its own, so emoji's surrogate pairs go through too.
exports.type = (text) =>
  send(
    Array.from({ length: text.length }, (_, i) => text.charCodeAt(i)).flatMap((unit) => [
      keyboard(0, unit, KEYEVENTF_UNICODE),
      keyboard(0, unit, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP),
    ]),
  );
