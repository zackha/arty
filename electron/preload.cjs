const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electron", {
  notifyMessage: (payload) => ipcRenderer.send("chat:notify", payload),
  onOpenThread: (handler) => void ipcRenderer.on("chat:open-thread", (_event, payload) => handler(payload)),
  notifyTicket: (payload) => ipcRenderer.send("ticket:notify", payload),
  onOpenTicket: (handler) => void ipcRenderer.on("ticket:open", (_event, payload) => handler(payload)),
  appInfo: () => ipcRenderer.invoke("app:info"),
});
