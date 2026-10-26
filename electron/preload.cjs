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

contextBridge.exposeInMainWorld("electron", {
  notifyMessage: (payload) => ipcRenderer.send("chat:notify", payload),
  onOpenThread: (handler) => void ipcRenderer.on("chat:open-thread", (_event, payload) => handler(payload)),
  notifyTicket: (payload) => ipcRenderer.send("ticket:notify", payload),
  onOpenTicket: (handler) => void ipcRenderer.on("ticket:open", (_event, payload) => handler(payload)),
  onReplyMessage: (handler) => void ipcRenderer.on("chat:reply", (_event, payload) => handler(payload)),
  onReplyTicket: (handler) => void ipcRenderer.on("ticket:reply", (_event, payload) => handler(payload)),
  notifyCall: (payload) => ipcRenderer.send("call:notify", payload),
  endCallNotification: () => ipcRenderer.send("call:notify-end"),
  onCallAnswer: (handler) => void ipcRenderer.on("call:answer", (_event, accept) => handler(accept)),
  onPickScreen: (handler) => void ipcRenderer.on("screen:pick", async (_event, sources) => ipcRenderer.send("screen:picked", await handler(sources))),
  appInfo: () => ipcRenderer.invoke("app:info"),
  systemInput: () => ipcRenderer.invoke("app:system-input"),
  setUnreadCount: (count) => ipcRenderer.send("app:unread", count, process.platform === "win32" && count > 0 ? drawUnreadBadge(count) : null),
});
