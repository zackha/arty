const { contextBridge, ipcRenderer } = require("electron");

// The unread count as a red circle for Windows to lay over the taskbar button, which it shows at 16px.
function drawUnreadBadge(count) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const context = canvas.getContext("2d");
  context.fillStyle = "#c42b1c";
  context.arc(16, 16, 16, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#ffffff";
  context.font = `600 ${count > 9 ? 17 : 22}px "Segoe UI", sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(count > 9 ? "9+" : String(count), 16, 17);
  return canvas.toDataURL();
}

// A click on the brief's notification can start Arty, and then reaches a page that isn't listening yet: it waits here.
let openBrief = null;
let briefWaiting = false;
ipcRenderer.on("brief:open", () => {
  if (openBrief) openBrief();
  else briefWaiting = true;
});

contextBridge.exposeInMainWorld("electron", {
  notifyMessage: (payload) => ipcRenderer.send("chat:notify", payload),
  onOpenThread: (handler) => void ipcRenderer.on("chat:open-thread", (_event, payload) => handler(payload)),
  notifyTicket: (payload) => ipcRenderer.send("ticket:notify", payload),
  onOpenTicket: (handler) => void ipcRenderer.on("ticket:open", (_event, payload) => handler(payload)),
  onReplyMessage: (handler) => void ipcRenderer.on("chat:reply", (_event, payload) => handler(payload)),
  onReplyTicket: (handler) => void ipcRenderer.on("ticket:reply", (_event, payload) => handler(payload)),
  notifyBrief: (payload) => ipcRenderer.send("brief:notify", payload),
  onOpenBrief: (handler) => {
    openBrief = handler;
    if (briefWaiting) handler();
    briefWaiting = false;
  },
  notifyCall: (payload) => ipcRenderer.send("call:notify", payload),
  endCallNotification: () => ipcRenderer.send("call:notify-end"),
  onCallAnswer: (handler) => void ipcRenderer.on("call:answer", (_event, accept) => handler(accept)),
  onPickScreen: (handler) => void ipcRenderer.on("screen:pick", async (_event, sources) => ipcRenderer.send("screen:picked", await handler(sources))),
  appInfo: () => ipcRenderer.invoke("app:info"),
  systemInput: () => ipcRenderer.invoke("app:system-input"),
  // The computer is going to sleep; returns a function that stops listening.
  onSuspend: (handler) => {
    const listener = () => handler();
    ipcRenderer.on("app:suspend", listener);
    return () => ipcRenderer.removeListener("app:suspend", listener);
  },
  setUnreadCount: (count) => ipcRenderer.send("app:unread", count, process.platform === "win32" && count > 0 ? drawUnreadBadge(count) : null),
  // The quick ticket window: shown and hidden, kept open while its file picker is, and the ticket it made. The main
  // window says once what its shortcut does.
  showQuickTicket: () => ipcRenderer.send("quick-ticket:show"),
  hideQuickTicket: () => ipcRenderer.send("quick-ticket:hide"),
  holdQuickTicket: (held) => ipcRenderer.send("quick-ticket:hold", held),
  quickTicketCreated: (payload) => ipcRenderer.send("quick-ticket:created", payload),
  announceQuickTicket: (payload) => ipcRenderer.send("quick-ticket:announce", payload),
  // While this window controls another computer, its own menu shortcuts (reload, close) stay off: those keys go there.
  ignoreMenuShortcuts: (ignore) => ipcRenderer.send("control:ignore-menu-shortcuts", ignore),
  // Screen control, on Windows alone for now (main.cjs CAN_CONTROL_SCREEN): whether the screen just shared can be
  // controlled, asking this person through Arty's own strip, the other side's input once allowed, and ending it from
  // here; onEnd hears when it ends there instead, and returns a function that stops listening.
  control:
    process.platform === "win32"
      ? {
          available: () => ipcRenderer.invoke("control:available"),
          ask: (person) => ipcRenderer.invoke("control:ask", person),
          input: (input) => ipcRenderer.send("control:input", input),
          end: () => ipcRenderer.send("control:end"),
          onEnd: (handler) => {
            const listener = () => handler();
            ipcRenderer.on("control:ended", listener);
            return () => ipcRenderer.removeListener("control:ended", listener);
          },
        }
      : undefined,
});
