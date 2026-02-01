const api = window.aiNote;
if (!api) {
  document.body.innerHTML = "<div style=\"padding:24px;color:#f5f7fb;font-family:Segoe UI, sans-serif;\">Backend not ready. Reload the app.</div>";
  throw new Error("window.aiNote not available");
}

const translations = {
  en: {
    brand: "AI Note",
    workspaceNew: "New workspace",
    workspaceNewChild: "New sub-workspace",
    sync: "Sync",
    indexAi: "Index AI",
    settings: "Settings",
    searchPlaceholder: "Search notes, notebooks, contacts",
    searchButton: "Search",
    searchResults: "Search results",
    searchModeAuto: "Auto",
    searchModeText: "Text",
    searchModeSemantic: "Semantic",
    structure: "Structure",
    newNotebook: "New notebook",
    newPage: "New page",
    pageTitle: "Untitled page",
    pageBody: "Write your notes...",
    save: "Save",
    delete: "Delete",
    attachments: "Attachments",
    addFile: "Add file",
    addLink: "Add link",
    contacts: "Contacts",
    addContact: "Add contact",
    share: "Share",
    shareCreate: "Create public link",
    settingsTitle: "Settings",
    settingsClose: "Close",
    settingsSave: "Save",
    settingsDb: "Database file",
    settingsAttachments: "Attachments folder",
    settingsSyncMode: "Sync mode",
    settingsSyncServer: "Sync server URL",
    settingsShareBase: "Share base URL",
    settingsAutoSync: "Auto sync",
    settingsAiBase: "AI base URL",
    settingsAiModel: "AI model",
    settingsDeviceId: "Device ID",
    settingsBrowse: "Browse",
    settingsWarning: "Changes will take effect after restart.",
    settingsSec: "sec",
    promptOk: "OK",
    promptCancel: "Cancel",
    settingsModeServer: "Server",
    settingsModeLocal: "Local only",
    aiReady: "AI: ready",
    aiOffline: "AI: offline",
    aiIndexed: "AI: indexed",
    emptyTree: "No items yet.",
    emptyAttachments: "No attachments yet.",
    emptyContacts: "No contacts yet.",
    emptyShares: "No share links.",
    emptySearch: "No results.",
    links: "Links",
    attachedFiles: "Attached Files",
    remove: "Remove",
    selectPageAttachments: "Select a page to see attachments.",
    selectPageContacts: "Select a page to manage contacts.",
    selectPageShare: "Select a page to share.",
    open: "Open",
    link: "Link",
    unlink: "Unlink",
    copyUrl: "Copy URL",
    revoke: "Revoke",
    promptWorkspace: "Workspace name",
    promptSubWorkspace: "Sub-workspace name",
    promptNotebook: "Notebook title",
    promptPage: "Page title",
    promptLinkUrl: "Link URL",
    promptLinkTitle: "Link title (optional)",
    promptContactName: "Contact name",
    promptContactEmail: "Email (optional)",
    promptContactPhone: "Phone (optional)",
    promptContactNotes: "Notes (optional)",
    alertSelectNotebook: "Select a notebook first.",
    alertSelectWorkspace: "Select a workspace first.",
    confirmDeletePage: "Delete this page?"
  },
  ru: {
    brand: "AI Note",
    workspaceNew: "Новое пространство",
    workspaceNewChild: "Подпространство",
    sync: "Синк",
    indexAi: "Индекс AI",
    settings: "Настройки",
    searchPlaceholder: "Поиск заметок, блокнотов, контактов",
    searchButton: "Поиск",
    searchResults: "Результаты поиска",
    searchModeAuto: "Авто",
    searchModeText: "Текст",
    searchModeSemantic: "Семантика",
    structure: "Структура",
    newNotebook: "Новый блокнот",
    newPage: "Новая страница",
    pageTitle: "Без названия",
    pageBody: "Пишите заметки...",
    save: "Сохранить",
    delete: "Удалить",
    attachments: "Вложения",
    addFile: "Добавить файл",
    addLink: "Добавить ссылку",
    contacts: "Контакты",
    addContact: "Добавить контакт",
    share: "Поделиться",
    shareCreate: "Создать публичную ссылку",
    settingsTitle: "Настройки",
    settingsClose: "Закрыть",
    settingsSave: "Сохранить",
    settingsDb: "Файл базы данных",
    settingsAttachments: "Папка вложений",
    settingsSyncMode: "Режим синка",
    settingsSyncServer: "URL сервера синка",
    settingsShareBase: "URL шаринга",
    settingsAutoSync: "Автосинк",
    settingsAiBase: "URL AI",
    settingsAiModel: "Модель AI",
    settingsDeviceId: "ID устройства",
    settingsBrowse: "Выбрать",
    settingsWarning: "Изменения вступят в силу после перезапуска.",
    settingsSec: "сек",
    promptOk: "ОК",
    promptCancel: "Отмена",
    settingsModeServer: "Сервер",
    settingsModeLocal: "Только локально",
    aiReady: "AI: готов",
    aiOffline: "AI: нет",
    aiIndexed: "AI: индекс",
    emptyTree: "Пока пусто.",
    emptyAttachments: "Вложений нет.",
    emptyContacts: "Контактов нет.",
    emptyShares: "Ссылок нет.",
    emptySearch: "Нет результатов.",
    links: "Ссылки",
    attachedFiles: "Прикреплённые файлы",
    remove: "Удалить",
    selectPageAttachments: "Выберите страницу для вложений.",
    selectPageContacts: "Выберите страницу для контактов.",
    selectPageShare: "Выберите страницу для шаринга.",
    open: "Открыть",
    link: "Привязать",
    unlink: "Отвязать",
    copyUrl: "Копировать URL",
    revoke: "Отозвать",
    promptWorkspace: "Название пространства",
    promptSubWorkspace: "Название подпространства",
    promptNotebook: "Название блокнота",
    promptPage: "Название страницы",
    promptLinkUrl: "URL ссылки",
    promptLinkTitle: "Заголовок ссылки (необязательно)",
    promptContactName: "Имя контакта",
    promptContactEmail: "Email (необязательно)",
    promptContactPhone: "Телефон (необязательно)",
    promptContactNotes: "Заметки (необязательно)",
    alertSelectNotebook: "Сначала выберите блокнот.",
    alertSelectWorkspace: "Сначала выберите пространство.",
    confirmDeletePage: "Удалить страницу?"
  }
};

const state = {
  workspaces: [],
  currentWorkspace: null,
  tree: [],
  currentPage: null,
  selectedNotebookId: null,
  expandedNodeIds: new Set(),
  publicBaseUrl: "http://localhost:4242",
  settings: null,
  aiAvailable: false,
  lang: "en"
};

const elements = {
  workspaceSelect: document.getElementById("workspace-select"),
  brandTitle: document.getElementById("brand-title"),
  sidebarBrand: document.getElementById("sidebar-brand"),
  workspaceAdd: document.getElementById("workspace-add"),
  workspaceAddChild: document.getElementById("workspace-add-child"),
  syncButton: document.getElementById("sync-button"),
  aiIndex: document.getElementById("ai-index"),
  aiStatus: document.getElementById("ai-status"),
  settingsButton: document.getElementById("settings-button"),
  langSelect: document.getElementById("lang-select"),
  searchMode: document.getElementById("search-mode"),
  searchInput: document.getElementById("search-input"),
  searchButton: document.getElementById("search-button"),
  searchResults: document.getElementById("search-results"),
  tree: document.getElementById("tree"),
  newNotebook: document.getElementById("new-notebook"),
  newPage: document.getElementById("new-page"),
  pageTitle: document.getElementById("page-title"),
  pageBody: document.getElementById("page-body"),
  savePage: document.getElementById("save-page"),
  deletePage: document.getElementById("delete-page"),
  attachmentsList: document.getElementById("attachments-list"),
  addFile: document.getElementById("add-file"),
  addLink: document.getElementById("add-link"),
  contactsList: document.getElementById("contacts-list"),
  addContact: document.getElementById("add-contact"),
  sharePage: document.getElementById("share-page"),
  shareList: document.getElementById("share-list"),
  settingsModal: document.getElementById("settings-modal"),
  settingsClose: document.getElementById("settings-close"),
  settingsSave: document.getElementById("settings-save"),
  settingsDbPath: document.getElementById("settings-db-path"),
  settingsDbBrowse: document.getElementById("settings-db-browse"),
  settingsAttachmentsPath: document.getElementById("settings-attachments-path"),
  settingsAttachmentsBrowse: document.getElementById("settings-attachments-browse"),
  settingsSyncMode: document.getElementById("settings-sync-mode"),
  settingsSyncBase: document.getElementById("settings-sync-base"),
  settingsShareBase: document.getElementById("settings-share-base"),
  settingsAutoSync: document.getElementById("settings-auto-sync"),
  settingsSyncInterval: document.getElementById("settings-sync-interval"),
  settingsAiBase: document.getElementById("settings-ai-base"),
  settingsAiModel: document.getElementById("settings-ai-model"),
  settingsDeviceId: document.getElementById("settings-device-id"),
  settingsWarning: document.getElementById("settings-warning"),
  sidebarWorkspaceName: document.getElementById("sidebar-workspace-name"),
  headingStructure: document.getElementById("heading-structure"),
  headingAttachments: document.getElementById("heading-attachments"),
  headingContacts: document.getElementById("heading-contacts"),
  headingShare: document.getElementById("heading-share"),
  headingSearchResults: document.getElementById("heading-search-results"),
  settingsTitle: document.getElementById("settings-title"),
  labelDb: document.getElementById("label-db"),
  labelAttachments: document.getElementById("label-attachments"),
  labelSyncMode: document.getElementById("label-sync-mode"),
  labelSyncBase: document.getElementById("label-sync-base"),
  labelShareBase: document.getElementById("label-share-base"),
  labelAutoSync: document.getElementById("label-auto-sync"),
  labelAiBase: document.getElementById("label-ai-base"),
  labelAiModel: document.getElementById("label-ai-model"),
  labelDeviceId: document.getElementById("label-device-id"),
  settingsSyncHint: document.getElementById("settings-sync-hint"),
  promptModal: document.getElementById("prompt-modal"),
  promptTitle: document.getElementById("prompt-title"),
  promptInput: document.getElementById("prompt-input"),
  promptOk: document.getElementById("prompt-ok"),
  promptCancel: document.getElementById("prompt-cancel")
};

function escapeHtml(value) {
  if (!value) {
    return "";
  }
  return value
    .toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function t(key) {
  return translations[state.lang]?.[key] ?? translations.en[key] ?? key;
}

let promptResolve = null;

function openPrompt(title, placeholder = "") {
  elements.promptTitle.textContent = title;
  elements.promptInput.value = "";
  elements.promptInput.placeholder = placeholder;
  elements.promptModal.classList.remove("hidden");
  elements.promptInput.focus();
  return new Promise((resolve) => {
    promptResolve = resolve;
  });
}

function closePrompt(value) {
  elements.promptModal.classList.add("hidden");
  if (promptResolve) {
    promptResolve(value);
  }
  promptResolve = null;
}

async function promptText(titleKey, placeholderKey) {
  const title = t(titleKey);
  const placeholder = placeholderKey ? t(placeholderKey) : "";
  const value = await openPrompt(title, placeholder);
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function updateAiStatus(statusKey) {
  const key = statusKey ?? (state.aiAvailable ? "aiReady" : "aiOffline");
  elements.aiStatus.textContent = t(key);
  elements.aiStatus.classList.toggle("active", state.aiAvailable);
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  elements.brandTitle.textContent = t("brand");
  elements.workspaceAdd.textContent = t("workspaceNew");
  elements.workspaceAddChild.textContent = t("workspaceNewChild");
  elements.syncButton.textContent = t("sync");
  elements.aiIndex.textContent = t("indexAi");
  elements.settingsButton.textContent = t("settings");
  elements.searchInput.placeholder = t("searchPlaceholder");
  elements.searchButton.textContent = t("searchButton");
  elements.headingStructure.textContent = t("structure");
  elements.newNotebook.textContent = t("newNotebook");
  elements.newPage.textContent = t("newPage");
  elements.pageTitle.placeholder = t("pageTitle");
  elements.pageBody.placeholder = t("pageBody");
  elements.savePage.textContent = t("save");
  elements.deletePage.textContent = t("delete");
  elements.headingAttachments.textContent = t("attachments");
  elements.addFile.textContent = t("addFile");
  elements.addLink.textContent = t("addLink");
  elements.headingContacts.textContent = t("contacts");
  elements.addContact.textContent = t("addContact");
  elements.headingShare.textContent = t("share");
  elements.sharePage.textContent = t("shareCreate");
  elements.headingSearchResults.textContent = t("searchResults");
  elements.settingsTitle.textContent = t("settingsTitle");
  elements.settingsClose.textContent = t("settingsClose");
  elements.settingsSave.textContent = t("settingsSave");
  elements.labelDb.textContent = t("settingsDb");
  elements.labelAttachments.textContent = t("settingsAttachments");
  elements.labelSyncMode.textContent = t("settingsSyncMode");
  elements.labelSyncBase.textContent = t("settingsSyncServer");
  elements.labelShareBase.textContent = t("settingsShareBase");
  elements.labelAutoSync.textContent = t("settingsAutoSync");
  elements.labelAiBase.textContent = t("settingsAiBase");
  elements.labelAiModel.textContent = t("settingsAiModel");
  elements.labelDeviceId.textContent = t("settingsDeviceId");
  elements.settingsDbBrowse.textContent = t("settingsBrowse");
  elements.settingsAttachmentsBrowse.textContent = t("settingsBrowse");
  elements.settingsWarning.textContent = t("settingsWarning");
  elements.settingsSyncHint.textContent = t("settingsSec");
  elements.promptOk.textContent = t("promptOk");
  elements.promptCancel.textContent = t("promptCancel");
  elements.sidebarBrand.textContent = t("brand");
  if (elements.sidebarWorkspaceName) {
    elements.sidebarWorkspaceName.textContent = state.currentWorkspace ? state.currentWorkspace.name : "";
  }
  elements.searchMode.options[0].textContent = t("searchModeAuto");
  elements.searchMode.options[1].textContent = t("searchModeText");
  elements.searchMode.options[2].textContent = t("searchModeSemantic");
  elements.settingsSyncMode.options[0].textContent = t("settingsModeServer");
  elements.settingsSyncMode.options[1].textContent = t("settingsModeLocal");
  updateAiStatus();
}

function setLanguage(lang) {
  state.lang = translations[lang] ? lang : "en";
  localStorage.setItem("ai-note-lang", state.lang);
  elements.langSelect.value = state.lang;
  applyTranslations();
  renderTree();
  refreshAttachments();
  refreshContacts();
  refreshShares();
  elements.searchResults.innerHTML = "";
}

function buildTreeMap(nodes) {
  const byParent = new Map();
  for (const node of nodes) {
    const parentId = node.parentId ?? null;
    if (!byParent.has(parentId)) {
      byParent.set(parentId, []);
    }
    byParent.get(parentId).push(node);
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order);
  }
  return byParent;
}

function renderTree() {
  elements.tree.innerHTML = "";
  if (!state.currentWorkspace) {
    elements.tree.innerHTML = `<div class="empty">${t("emptyTree")}</div>`;
    return;
  }
  if (!state.tree.length) {
    elements.tree.innerHTML = `<div class="empty">${t("emptyTree")}</div>`;
    return;
  }
  const byParent = buildTreeMap(state.tree);

  const walk = (parentId, depth) => {
    const nodes = byParent.get(parentId) ?? [];
    for (const node of nodes) {
      const hasChildren = (node.type === "notebook" || node.type === "workspace") && (node.hasChildren || (byParent.get(node.id) ?? []).length > 0);
      const isExpanded = hasChildren && (state.expandedNodeIds.has(node.id) || state.selectedNotebookId === node.id || (state.currentPage && byParent.get(node.id)?.some((c) => c.id === state.currentPage?.notebookId)));
      const item = document.createElement("div");
      item.className = `tree-node ${node.type}`;
      if (node.type === "page" && state.currentPage?.id === node.id) {
        item.classList.add("active");
      }
      if (node.type === "notebook" && state.selectedNotebookId === node.id) {
        item.classList.add("active");
      }
      if (node.type === "workspace" && state.currentWorkspace?.id === node.id) {
        item.classList.add("active");
      }
      item.style.paddingLeft = `${12 + depth * 16}px`;
      item.dataset.id = node.id;
      item.dataset.type = node.type;
      const arrow = hasChildren
        ? `<span class="tree-arrow" data-id="${escapeHtml(node.id)}" aria-hidden="true">${isExpanded ? "▼" : "▶"}</span>`
        : "";
      const label = `<span class="tree-label">${escapeHtml(node.title)}</span>`;
      item.innerHTML = `${arrow}<span class="dot"></span>${label}`;
      const arrowEl = item.querySelector(".tree-arrow");
      if (arrowEl) {
        arrowEl.addEventListener("click", (e) => {
          e.stopPropagation();
          if (state.expandedNodeIds.has(node.id)) {
            state.expandedNodeIds.delete(node.id);
          } else {
            state.expandedNodeIds.add(node.id);
          }
          renderTree();
        });
      }
      item.addEventListener("click", (e) => {
        if (e.target.closest(".tree-arrow")) return;
        handleTreeClick(node);
      });
      elements.tree.appendChild(item);
      if (hasChildren && isExpanded) {
        walk(node.id, depth + 1);
      }
    }
  };

  walk(null, 0);
}

async function refreshTree() {
  state.workspaces = await api.workspace.list();
  state.tree = state.currentWorkspace
    ? await api.tree.list(state.currentWorkspace.id)
    : [];
  renderWorkspaces();
  updateSidebarWorkspaceName();
  renderTree();
}

function updateSidebarWorkspaceName() {
  if (elements.sidebarWorkspaceName) {
    elements.sidebarWorkspaceName.textContent = state.currentWorkspace ? state.currentWorkspace.name : "";
  }
}

function renderWorkspaces() {
  elements.workspaceSelect.innerHTML = "";
  for (const workspace of state.workspaces) {
    const option = document.createElement("option");
    option.value = workspace.id;
    option.textContent = workspace.name;
    if (state.currentWorkspace?.id === workspace.id) {
      option.selected = true;
    }
    elements.workspaceSelect.appendChild(option);
  }
}

function clearPage() {
  state.currentPage = null;
  elements.pageTitle.value = "";
  elements.pageBody.value = "";
  elements.attachmentsList.innerHTML = "";
  elements.contactsList.innerHTML = "";
  elements.shareList.innerHTML = "";
}

async function openPage(pageId) {
  const page = await api.page.get(pageId);
  if (!page) {
    return;
  }
  state.currentPage = page;
  state.selectedNotebookId = page.notebookId;
  elements.pageTitle.value = page.title;
  elements.pageBody.value = page.content.body;
  await refreshAttachments();
  await refreshContacts();
  await refreshShares();
  renderTree();
}

async function handleTreeClick(node) {
  if (node.type === "workspace") {
    const workspace = await api.workspace.use(node.id);
    state.currentWorkspace = workspace;
    elements.workspaceSelect.value = workspace.id;
    state.selectedNotebookId = null;
    clearPage();
    renderTree();
    return;
  }
  if (node.type === "page") {
    if (node.workspaceId) {
      const workspace = await api.workspace.use(node.workspaceId);
      state.currentWorkspace = workspace;
      elements.workspaceSelect.value = workspace.id;
    }
    await openPage(node.id);
    return;
  }
  if (node.type === "notebook") {
    if (node.workspaceId) {
      const workspace = await api.workspace.use(node.workspaceId);
      state.currentWorkspace = workspace;
      elements.workspaceSelect.value = workspace.id;
    }
    state.selectedNotebookId = node.id;
    renderTree();
  }
}

async function refreshAttachments() {
  if (!state.currentPage) {
    elements.attachmentsList.innerHTML = `<div class="empty">${t("selectPageAttachments")}</div>`;
    return;
  }
  const attachments = await api.attachments.list(state.currentPage.id);
  const links = attachments.filter((a) => a.type === "link");
  const files = attachments.filter((a) => a.type === "file" || a.type === "image");

  let html = "";
  html += `<h4 class="attachments-subheading">${escapeHtml(t("links"))}</h4>`;
  if (!links.length) {
    html += `<div class="empty attachments-sub">—</div>`;
  } else {
    for (const attachment of links) {
      const title = attachment.previewMetadata?.title || attachment.filename || attachment.externalUrl || "";
      html += `<div class="list-item" data-attachment-id="${escapeHtml(attachment.id)}">
        <div class="meta"><strong>${escapeHtml(title)}</strong><span class="meta-url">${escapeHtml(attachment.externalUrl || "")}</span></div>
        <div class="item-actions">
          <button type="button" class="btn-open">${t("open")}</button>
          <button type="button" class="btn-remove">${t("remove")}</button>
        </div>
      </div>`;
    }
  }
  html += `<h4 class="attachments-subheading">${escapeHtml(t("attachedFiles"))}</h4>`;
  if (!files.length) {
    html += `<div class="empty attachments-sub">—</div>`;
  } else {
    for (const attachment of files) {
      const isImage = attachment.type === "image";
      const thumb = isImage
        ? `<div class="attachment-thumb" data-attachment-id="${escapeHtml(attachment.id)}" data-load="image"></div>`
        : "";
      html += `<div class="list-item list-item-file" data-attachment-id="${escapeHtml(attachment.id)}">
        ${thumb}
        <div class="meta"><strong>${escapeHtml(attachment.filename)}</strong><span>${attachment.type}</span></div>
        <div class="item-actions">
          ${attachment.storagePath ? `<button type="button" class="btn-open">${t("open")}</button>` : ""}
          <button type="button" class="btn-remove">${t("remove")}</button>
        </div>
      </div>`;
    }
  }
  elements.attachmentsList.innerHTML = html;

  elements.attachmentsList.querySelectorAll(".btn-open").forEach((btn) => {
    const row = btn.closest(".list-item");
    const id = row?.dataset?.attachmentId;
    const att = attachments.find((a) => a.id === id);
    if (!att) return;
    btn.addEventListener("click", () => {
      if (att.type === "link" && att.externalUrl) api.shell.openExternal(att.externalUrl);
      else if (att.storagePath) api.shell.openPath(att.storagePath);
    });
  });
  elements.attachmentsList.querySelectorAll(".btn-remove").forEach((btn) => {
    const row = btn.closest(".list-item");
    const id = row?.dataset?.attachmentId;
    if (!id) return;
    btn.addEventListener("click", async () => {
      await api.attachments.delete(id);
      await refreshAttachments();
    });
  });

  elements.attachmentsList.querySelectorAll(".attachment-thumb[data-load=image]").forEach((el) => {
    const id = el.dataset?.attachmentId;
    if (!id) return;
    api.attachments.getDataUrl(id).then((dataUrl) => {
      if (dataUrl) {
        const img = document.createElement("img");
        img.src = dataUrl;
        img.alt = "";
        img.className = "attachment-preview-img";
        el.appendChild(img);
      }
    });
  });
}

async function refreshContacts() {
  if (!state.currentPage) {
    elements.contactsList.innerHTML = `<div class="empty">${t("selectPageContacts")}</div>`;
    return;
  }
  const [contacts, linked] = await Promise.all([
    api.contacts.list(),
    api.contacts.pageLinks(state.currentPage.id)
  ]);
  const linkedIds = new Set(linked.map((contact) => contact.id));
  if (!contacts.length) {
    elements.contactsList.innerHTML = `<div class="empty">${t("emptyContacts")}</div>`;
    return;
  }
  elements.contactsList.innerHTML = "";
  for (const contact of contacts) {
    const row = document.createElement("div");
    row.className = "list-item";
    const meta = document.createElement("div");
    meta.className = "meta";
    const subtitle = contact.email || contact.phone || "";
    meta.innerHTML = `<strong>${escapeHtml(contact.displayName)}</strong><span>${escapeHtml(subtitle)}</span>`;
    const actions = document.createElement("div");
    actions.className = "item-actions";
    const toggle = document.createElement("button");
    toggle.textContent = linkedIds.has(contact.id) ? t("unlink") : t("link");
    toggle.addEventListener("click", async () => {
      if (linkedIds.has(contact.id)) {
        await api.contacts.unlink(state.currentPage.id, contact.id);
      } else {
        await api.contacts.link(state.currentPage.id, contact.id);
      }
      await refreshContacts();
    });
    actions.appendChild(toggle);
    row.appendChild(meta);
    row.appendChild(actions);
    elements.contactsList.appendChild(row);
  }
}

async function refreshShares() {
  if (!state.currentPage) {
    elements.shareList.innerHTML = `<div class="empty">${t("selectPageShare")}</div>`;
    return;
  }
  const links = await api.share.list("page", state.currentPage.id);
  if (!links.length) {
    elements.shareList.innerHTML = `<div class="empty">${t("emptyShares")}</div>`;
    return;
  }
  elements.shareList.innerHTML = "";
  for (const link of links) {
    const row = document.createElement("div");
    row.className = "list-item";
    const meta = document.createElement("div");
    meta.className = "meta";
    const publicUrl = `${state.publicBaseUrl.replace(/\\/$/, "")}/share/public/${link.token}`;
    meta.innerHTML = `<strong>${escapeHtml(link.id)}</strong><span>${escapeHtml(publicUrl)}</span>`;
    const actions = document.createElement("div");
    actions.className = "item-actions";
    const copy = document.createElement("button");
    copy.textContent = t("copyUrl");
    copy.addEventListener("click", async () => {
      await navigator.clipboard.writeText(publicUrl);
    });
    const revoke = document.createElement("button");
    revoke.textContent = t("revoke");
    revoke.addEventListener("click", async () => {
      await api.share.revoke(link.id);
      await refreshShares();
    });
    actions.appendChild(copy);
    actions.appendChild(revoke);
    row.appendChild(meta);
    row.appendChild(actions);
    elements.shareList.appendChild(row);
  }
}

async function handleSavePage() {
  if (!state.currentPage) {
    return;
  }
  const updated = {
    ...state.currentPage,
    title: elements.pageTitle.value.trim() || state.currentPage.title,
    content: {
      ...state.currentPage.content,
      body: elements.pageBody.value
    },
    updatedAt: new Date().toISOString()
  };
  await api.page.save(updated);
  state.currentPage = updated;
  await refreshTree();
}

async function handleDeletePage() {
  if (!state.currentPage) {
    return;
  }
  const yes = window.confirm(t("confirmDeletePage"));
  if (!yes) {
    return;
  }
  await api.page.delete(state.currentPage.id);
  clearPage();
  await refreshTree();
}

async function handleNewNotebook() {
  if (!state.currentWorkspace) {
    window.alert(t("alertSelectWorkspace"));
    return;
  }
  const title = await promptText("promptNotebook");
  if (!title) {
    return;
  }
  const parentId = state.selectedNotebookId ?? null;
  await api.notebook.create(title.trim(), parentId);
  await refreshTree();
}

async function handleNewPage() {
  if (!state.selectedNotebookId) {
    window.alert(t("alertSelectNotebook"));
    return;
  }
  const title = await promptText("promptPage");
  if (!title) {
    return;
  }
  const page = await api.page.create(state.selectedNotebookId, title.trim());
  await refreshTree();
  await openPage(page.id);
}

async function handleAddFile() {
  if (!state.currentPage) {
    return;
  }
  const filePath = await api.attachments.pickFile();
  if (!filePath) {
    return;
  }
  await api.attachments.addFile(state.currentPage.id, filePath);
  await refreshAttachments();
}

async function handleAddLink() {
  if (!state.currentPage) {
    return;
  }
  const url = await promptText("promptLinkUrl");
  if (!url) {
    return;
  }
  const title = await promptText("promptLinkTitle");
  await api.attachments.addLink(state.currentPage.id, url.trim(), title?.trim());
  await refreshAttachments();
}

async function handleAddContact() {
  const name = await promptText("promptContactName");
  if (!name) {
    return;
  }
  const email = (await promptText("promptContactEmail")) || undefined;
  const phone = (await promptText("promptContactPhone")) || undefined;
  const notes = (await promptText("promptContactNotes")) || undefined;
  const now = new Date().toISOString();
  const contact = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    displayName: name.trim(),
    email: email?.trim() || undefined,
    phone: phone?.trim() || undefined,
    notes: notes?.trim() || undefined,
    createdAt: now,
    updatedAt: now
  };
  await api.contacts.create(contact);
  await refreshContacts();
}

async function handleSearch() {
  const query = elements.searchInput.value.trim();
  if (!query) {
    return;
  }
  const mode = elements.searchMode.value;
  const results = await api.search(query, mode);
  if (!results.length) {
    elements.searchResults.innerHTML = `<div class="empty">${t("emptySearch")}</div>`;
    return;
  }
  elements.searchResults.innerHTML = "";
    for (const result of results) {
    const row = document.createElement("div");
    row.className = "list-item list-item-search";
    const snippet = result.snippet ? escapeHtml(result.snippet) : result.entityId;
    const typeLabel = result.entityType === "page" ? "Page" : result.entityType === "notebook" ? "Notebook" : result.entityType;
    row.innerHTML = `<div class="meta"><strong>${escapeHtml(typeLabel)}</strong><span class="search-snippet">${snippet}</span></div>`;
    row.addEventListener("click", async () => {
      if (result.entityType === "page") {
        await openPage(result.entityId);
      }
    });
    elements.searchResults.appendChild(row);
  }
}

async function handleSharePage() {
  if (!state.currentPage) {
    return;
  }
  await api.share.create("page", state.currentPage.id);
  await refreshShares();
}

async function handleSync() {
  await api.sync.run();
}

async function handleWorkspaceChange() {
  const id = elements.workspaceSelect.value;
  const workspace = await api.workspace.use(id);
  state.currentWorkspace = workspace;
  state.selectedNotebookId = null;
  clearPage();
  updateSidebarWorkspaceName();
  await refreshTree();
}

function openSettings() {
  elements.settingsModal.classList.remove("hidden");
}

function closeSettings() {
  elements.settingsModal.classList.add("hidden");
}

function loadSettingsForm() {
  if (!state.settings) {
    return;
  }
  const config = state.settings.config ?? {};
  const defaults = state.settings.defaults ?? {};
  elements.settingsDbPath.value = config.storage?.dbPath ?? defaults.dbPath ?? "";
  elements.settingsAttachmentsPath.value =
    config.storage?.attachmentsPath ?? defaults.attachmentsPath ?? "";
  elements.settingsSyncMode.value = config.sync?.mode ?? defaults.syncMode ?? "server";
  elements.settingsSyncBase.value = config.sync?.baseUrl ?? defaults.syncBaseUrl ?? "";
  elements.settingsShareBase.value =
    config.sync?.shareBaseUrl ?? defaults.shareBaseUrl ?? elements.settingsSyncBase.value;
  elements.settingsAutoSync.checked = config.sync?.autoSync ?? defaults.autoSync ?? true;
  elements.settingsSyncInterval.value = String(
    config.sync?.intervalSec ?? defaults.intervalSec ?? 30
  );
  elements.settingsAiBase.value = config.ai?.baseUrl ?? defaults.aiBaseUrl ?? "";
  elements.settingsAiModel.value = config.ai?.model ?? defaults.aiModel ?? "";
  elements.settingsDeviceId.value = config.deviceId ?? "";
  elements.settingsWarning.classList.add("hidden");
}

async function saveSettings() {
  if (!state.settings) {
    return;
  }
  const previous = state.settings.config ?? {};
  const defaults = state.settings.defaults ?? {};
  const nextConfig = {
    ...previous,
    storage: {
      dbPath: elements.settingsDbPath.value.trim() || defaults.dbPath,
      attachmentsPath: elements.settingsAttachmentsPath.value.trim() || defaults.attachmentsPath
    },
    sync: {
      ...previous.sync,
      mode: elements.settingsSyncMode.value,
      baseUrl: elements.settingsSyncBase.value.trim() || defaults.syncBaseUrl,
      shareBaseUrl:
        elements.settingsShareBase.value.trim() ||
        elements.settingsSyncBase.value.trim() ||
        defaults.shareBaseUrl,
      autoSync: elements.settingsAutoSync.checked,
      intervalSec: Number(elements.settingsSyncInterval.value) || defaults.intervalSec
    },
    ai: {
      ...previous.ai,
      baseUrl: elements.settingsAiBase.value.trim() || defaults.aiBaseUrl,
      model: elements.settingsAiModel.value.trim() || defaults.aiModel
    }
  };
  const result = await api.settings.save(nextConfig);
  state.settings.config = nextConfig;
  state.publicBaseUrl = nextConfig.sync?.shareBaseUrl ?? state.publicBaseUrl;
  if (result?.requiresRestart) {
    elements.settingsWarning.classList.remove("hidden");
  } else {
    closeSettings();
  }
}

async function bootstrap() {
  const init = await api.init();
  state.currentWorkspace = init.workspace;
  state.workspaces = init.workspaces;
  state.tree = state.currentWorkspace ? await api.tree.list(state.currentWorkspace.id) : [];
  state.publicBaseUrl = init.publicBaseUrl || state.publicBaseUrl;
  state.aiAvailable = init.aiAvailable;

  const savedLang = localStorage.getItem("ai-note-lang");
  state.lang = savedLang && translations[savedLang] ? savedLang : "en";
  elements.langSelect.value = state.lang;
  applyTranslations();

  renderWorkspaces();
  updateSidebarWorkspaceName();
  renderTree();
  updateAiStatus();

  state.settings = await api.settings.get();
  loadSettingsForm();
}

elements.workspaceSelect.addEventListener("change", handleWorkspaceChange);
elements.workspaceAdd.addEventListener("click", async () => {
  const name = await promptText("promptWorkspace");
  if (!name) {
    return;
  }
  const workspace = await api.workspace.create(name.trim(), null);
  state.currentWorkspace = workspace;
  state.workspaces = await api.workspace.list();
  renderWorkspaces();
  clearPage();
  await refreshTree();
});

elements.workspaceAddChild.addEventListener("click", async () => {
  if (!state.currentWorkspace) {
    return;
  }
  const name = await promptText("promptSubWorkspace");
  if (!name) {
    return;
  }
  const workspace = await api.workspace.create(name.trim(), state.currentWorkspace.id);
  state.currentWorkspace = workspace;
  state.workspaces = await api.workspace.list();
  renderWorkspaces();
  clearPage();
  await refreshTree();
});

elements.newNotebook.addEventListener("click", handleNewNotebook);
elements.newPage.addEventListener("click", handleNewPage);
elements.savePage.addEventListener("click", handleSavePage);
elements.deletePage.addEventListener("click", handleDeletePage);
elements.addFile.addEventListener("click", handleAddFile);
elements.addLink.addEventListener("click", handleAddLink);
elements.addContact.addEventListener("click", handleAddContact);
elements.searchButton.addEventListener("click", handleSearch);
elements.searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleSearch();
  }
});
elements.syncButton.addEventListener("click", handleSync);
elements.aiIndex.addEventListener("click", async () => {
  await api.ai.index();
  elements.aiStatus.textContent = t("aiIndexed");
  elements.aiStatus.classList.add("active");
});
elements.sharePage.addEventListener("click", handleSharePage);
elements.langSelect.addEventListener("change", (event) => {
  setLanguage(event.target.value);
});
elements.promptCancel.addEventListener("click", () => closePrompt(null));
elements.promptOk.addEventListener("click", () => closePrompt(elements.promptInput.value));
elements.promptModal.addEventListener("click", (event) => {
  if (event.target === elements.promptModal) {
    closePrompt(null);
  }
});
elements.promptInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    closePrompt(elements.promptInput.value);
  }
  if (event.key === "Escape") {
    closePrompt(null);
  }
});

elements.settingsButton.addEventListener("click", () => {
  loadSettingsForm();
  openSettings();
});
elements.settingsClose.addEventListener("click", closeSettings);
elements.settingsSave.addEventListener("click", saveSettings);
elements.settingsDbBrowse.addEventListener("click", async () => {
  const filePath = await api.settings.pickDbFile();
  if (filePath) {
    elements.settingsDbPath.value = filePath;
  }
});
elements.settingsAttachmentsBrowse.addEventListener("click", async () => {
  const dirPath = await api.settings.pickDir();
  if (dirPath) {
    elements.settingsAttachmentsPath.value = dirPath;
  }
});

bootstrap().catch((error) => {
  console.error("Failed to bootstrap UI", error);
});
