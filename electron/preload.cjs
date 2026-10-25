const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electron", {
  notifyMessage: (payload) => ipcRenderer.send("chat:notify", payload),
  onOpenThread: (handler) => void ipcRenderer.on("chat:open-thread", (_event, payload) => handler(payload)),
  notifyTicket: (payload) => ipcRenderer.send("ticket:notify", payload),
  onOpenTicket: (handler) => void ipcRenderer.on("ticket:open", (_event, payload) => handler(payload)),
  notifyCall: (payload) => ipcRenderer.send("call:notify", payload),
  endCallNotification: () => ipcRenderer.send("call:notify-end"),
  onPickScreen: (handler) => void ipcRenderer.on("screen:pick", async (_event, sources) => ipcRenderer.send("screen:picked", await handler(sources))),
  appInfo: () => ipcRenderer.invoke("app:info"),
  systemInput: () => ipcRenderer.invoke("app:system-input"),
});
