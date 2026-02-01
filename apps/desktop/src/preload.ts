import { contextBridge, ipcRenderer } from "electron";

const api = {
  init: () => ipcRenderer.invoke("app:init"),
  workspace: {
    list: () => ipcRenderer.invoke("workspace:list"),
    create: (name: string, parentId?: string | null) =>
      ipcRenderer.invoke("workspace:create", { name, parentId }),
    use: (id: string) => ipcRenderer.invoke("workspace:use", { id })
  },
  tree: {
    list: (workspaceId: string) => ipcRenderer.invoke("tree:list", { workspaceId })
  },
  notebook: {
    create: (title: string, parentId?: string | null) =>
      ipcRenderer.invoke("notebook:create", { title, parentId })
  },
  page: {
    create: (notebookId: string, title: string) =>
      ipcRenderer.invoke("page:create", { notebookId, title }),
    get: (id: string) => ipcRenderer.invoke("page:get", { id }),
    save: (page: unknown) => ipcRenderer.invoke("page:save", { page }),
    delete: (id: string) => ipcRenderer.invoke("page:delete", { id })
  },
  attachments: {
    list: (pageId: string) => ipcRenderer.invoke("attachments:list", { pageId }),
    getDataUrl: (id: string) => ipcRenderer.invoke("attachments:getDataUrl", { id }),
    delete: (id: string) => ipcRenderer.invoke("attachments:delete", { id }),
    pickFile: () => ipcRenderer.invoke("attachments:pickFile"),
    addFile: (pageId: string, filePath: string) =>
      ipcRenderer.invoke("attachments:addFile", { pageId, filePath }),
    addLink: (pageId: string, url: string, title?: string) =>
      ipcRenderer.invoke("attachments:addLink", { pageId, url, title })
  },
  contacts: {
    list: () => ipcRenderer.invoke("contacts:list"),
    create: (contact: unknown) => ipcRenderer.invoke("contacts:create", contact),
    delete: (id: string) => ipcRenderer.invoke("contacts:delete", { id }),
    link: (pageId: string, contactId: string) =>
      ipcRenderer.invoke("contacts:link", { pageId, contactId }),
    unlink: (pageId: string, contactId: string) =>
      ipcRenderer.invoke("contacts:unlink", { pageId, contactId }),
    pageLinks: (pageId: string) => ipcRenderer.invoke("contacts:pageLinks", { pageId }),
    contactPages: (contactId: string) => ipcRenderer.invoke("contacts:contactPages", { contactId })
  },
  search: (query: string, mode?: string) => ipcRenderer.invoke("search", { query, mode }),
  ai: {
    status: () => ipcRenderer.invoke("ai:status"),
    index: () => ipcRenderer.invoke("ai:index")
  },
  sync: {
    run: () => ipcRenderer.invoke("sync:run")
  },
  share: {
    create: (resourceType: string, resourceId: string) =>
      ipcRenderer.invoke("share:create", { resourceType, resourceId }),
    list: (resourceType: string, resourceId: string) =>
      ipcRenderer.invoke("share:list", { resourceType, resourceId }),
    revoke: (id: string) => ipcRenderer.invoke("share:revoke", { id })
  },
  shell: {
    openExternal: (url: string) => ipcRenderer.invoke("shell:openExternal", { url }),
    openPath: (filePath: string) => ipcRenderer.invoke("shell:openPath", { filePath })
  },
  settings: {
    get: () => ipcRenderer.invoke("settings:get"),
    save: (config: unknown) => ipcRenderer.invoke("settings:save", { config }),
    pickDbFile: () => ipcRenderer.invoke("settings:pickDbFile"),
    pickDir: () => ipcRenderer.invoke("settings:pickDir")
  }
};

contextBridge.exposeInMainWorld("aiNote", api);
