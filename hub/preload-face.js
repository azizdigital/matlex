/* MatLex Hub · jambatan untuk muka MatLex desktop (app/ yang sama seperti di phone). */
'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('matlexDesktop', {
  linkSend: s => ipcRenderer.send('face:send', String(s)),
  linkOpen: () => ipcRenderer.send('face:open'),
  onLink: cb => ipcRenderer.on('face:link', (e, type, data) => cb(type, data))
});
