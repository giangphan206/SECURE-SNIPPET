const STORAGE_KEY = "pastebin_api_key";
const MAX_CONTENT_BYTES = 10 * 1024;

const state = {
  apiKey: localStorage.getItem(STORAGE_KEY) || "",
  currentUser: null,
  activeTab: "public",
  snippets: [],
  filterQuery: "",
  activeSnippet: null,
  editingSnippetId: null,
};

const el = {
  brandHome: document.getElementById("brand-home"),
  openByIdForm: document.getElementById("open-by-id-form"),
  openIdInput: document.getElementById("open-id-input"),
  openAuthBtn: document.getElementById("open-auth-btn"),
  userDot: document.getElementById("user-dot"),
  userStatusLabel: document.getElementById("user-status-label"),
  userRoleBadge: document.getElementById("user-role-badge"),
  newSnippetBtn: document.getElementById("new-snippet-btn"),

  tabs: Array.from(document.querySelectorAll(".tab")),
  tabMine: document.getElementById("tab-mine"),
  tabAll: document.getElementById("tab-all"),
  tabMaintenance: document.getElementById("tab-maintenance"),
  listControls: document.getElementById("list-controls"),
  filterInput: document.getElementById("filter-input"),
  refreshBtn: document.getElementById("refresh-btn"),

  snippetsSection: document.getElementById("snippets-section"),
  listSummary: document.getElementById("list-summary"),
  snippetsGrid: document.getElementById("snippets-grid"),
  snippetsEmpty: document.getElementById("snippets-empty"),
  emptyTitle: document.getElementById("empty-title"),
  emptyDesc: document.getElementById("empty-desc"),

  maintenanceSection: document.getElementById("maintenance-section"),
  refreshStatsBtn: document.getElementById("refresh-stats-btn"),
  runCleanupBtn: document.getElementById("run-cleanup-btn"),
  statTotal: document.getElementById("stat-total"),
  statActive: document.getElementById("stat-active"),
  statPublic: document.getElementById("stat-public"),
  statPrivate: document.getElementById("stat-private"),
  statExpired: document.getElementById("stat-expired"),
  cleanupReportContainer: document.getElementById("cleanup-report-container"),

  authModal: document.getElementById("auth-modal"),
  customAuthForm: document.getElementById("custom-auth-form"),
  customApiKeyInput: document.getElementById("custom-api-key-input"),
  authError: document.getElementById("auth-error"),

  detailModal: document.getElementById("detail-modal"),
  detailTitle: document.getElementById("detail-title"),
  detailBadges: document.getElementById("detail-badges"),
  detailLoading: document.getElementById("detail-loading"),
  detailError: document.getElementById("detail-error"),
  detailErrorMsg: document.getElementById("detail-error-msg"),
  detailErrorAuthAction: document.getElementById("detail-error-auth-action"),
  detailLoginBtn: document.getElementById("detail-login-btn"),
  detailContentWrap: document.getElementById("detail-content-wrap"),
  detailMetaGrid: document.getElementById("detail-meta-grid"),
  detailViewsProgressWrap: document.getElementById("detail-views-progress-wrap"),
  detailViewsText: document.getElementById("detail-views-text"),
  detailViewsBar: document.getElementById("detail-views-bar"),
  copyIdBtn: document.getElementById("copy-id-btn"),
  copyContentBtn: document.getElementById("copy-content-btn"),
  detailCode: document.getElementById("detail-code"),
  editSnippetBtn: document.getElementById("edit-snippet-btn"),
  deleteSnippetBtn: document.getElementById("delete-snippet-btn"),

  formModal: document.getElementById("form-modal"),
  formModalTitle: document.getElementById("form-modal-title"),
  snippetForm: document.getElementById("snippet-form"),
  snippetTitleInput: document.getElementById("snippet-title-input"),
  snippetContentInput: document.getElementById("snippet-content-input"),
  contentByteCounter: document.getElementById("content-byte-counter"),
  snippetMaxviewsInput: document.getElementById("snippet-maxviews-input"),
  snippetExpiresInput: document.getElementById("snippet-expires-input"),
  snippetPrivateInput: document.getElementById("snippet-private-input"),
  formError: document.getElementById("form-error"),
  formSubmitBtn: document.getElementById("form-submit-btn"),

  toastContainer: document.getElementById("toast-container"),
};

async function apiFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.apiKey) {
    headers.set("x-api-key", state.apiKey);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...options, headers });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { ok: response.ok, status: response.status, data };
}

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function openModal(modal) {
  modal.classList.remove("hidden");
}

function closeModal(modal) {
  modal.classList.add("hidden");
}

function closeAllModals() {
  closeModal(el.authModal);
  closeModal(el.detailModal);
  closeModal(el.formModal);
}

function formatDate(isoString) {
  if (!isoString) return "Không giới hạn";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createBadge(text, className) {
  const span = document.createElement("span");
  span.className = `badge ${className}`;
  span.textContent = text;
  return span;
}

function getStatusBadge(snippet) {
  if (snippet.inactiveReason === "expired") {
    return createBadge("Hết hạn", "badge-expired");
  }
  if (snippet.inactiveReason === "maxViews") {
    return createBadge("Hết lượt xem", "badge-maxviews");
  }
  return createBadge("Đang hoạt động", "badge-active");
}

function renderAuthUI() {
  const user = state.currentUser;
  if (user) {
    el.userDot.classList.add("online");
    el.userStatusLabel.textContent = user.username;
    el.userRoleBadge.textContent = user.role;
    el.userRoleBadge.classList.remove("hidden");
    el.tabMine.classList.remove("hidden");

    const isAdmin = user.role === "admin";
    el.tabAll.classList.toggle("hidden", !isAdmin);
    el.tabMaintenance.classList.toggle("hidden", !isAdmin);
  } else {
    el.userDot.classList.remove("online");
    el.userStatusLabel.textContent = "Khách";
    el.userRoleBadge.classList.add("hidden");
    el.tabMine.classList.add("hidden");
    el.tabAll.classList.add("hidden");
    el.tabMaintenance.classList.add("hidden");

    if (state.activeTab !== "public") {
      state.activeTab = "public";
    }
  }

  updateTabStyles();
}

function updateTabStyles() {
  for (const tabBtn of el.tabs) {
    const isActive = tabBtn.dataset.tab === state.activeTab;
    tabBtn.classList.toggle("active", isActive);
    tabBtn.setAttribute("aria-selected", String(isActive));
  }

  const isMaintenance = state.activeTab === "maintenance";
  el.snippetsSection.classList.toggle("hidden", isMaintenance);
  el.listControls.classList.toggle("hidden", isMaintenance);
  el.maintenanceSection.classList.toggle("hidden", !isMaintenance);
}

async function verifyStoredAuth() {
  if (!state.apiKey) {
    state.currentUser = null;
    renderAuthUI();
    return;
  }

  const result = await apiFetch("/api/auth/me");
  if (result.ok && result.data?.user) {
    state.currentUser = result.data.user;
  } else {
    state.apiKey = "";
    state.currentUser = null;
    localStorage.removeItem(STORAGE_KEY);
  }
  renderAuthUI();
}

async function setApiKeyAndVerify(newKey) {
  const trimmed = String(newKey || "").trim();
  el.authError.classList.add("hidden");

  if (!trimmed) {
    state.apiKey = "";
    state.currentUser = null;
    localStorage.removeItem(STORAGE_KEY);
    renderAuthUI();
    closeModal(el.authModal);
    showToast("Đã chuyển sang chế độ Khách.", "info");
    await loadCurrentView();
    return true;
  }

  const previousKey = state.apiKey;
  state.apiKey = trimmed;
  const result = await apiFetch("/api/auth/me");

  if (!result.ok || !result.data?.user) {
    state.apiKey = previousKey;
    el.authError.textContent = result.data?.message || "API Key không hợp lệ.";
    el.authError.classList.remove("hidden");
    return false;
  }

  state.currentUser = result.data.user;
  localStorage.setItem(STORAGE_KEY, trimmed);
  renderAuthUI();
  closeModal(el.authModal);
  showToast(`Đã đăng nhập: ${state.currentUser.username} (${state.currentUser.role})`, "success");
  await loadCurrentView();
  return true;
}

function getFilteredSnippets() {
  const q = state.filterQuery.trim().toLowerCase();
  if (!q) return state.snippets;
  return state.snippets.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
  );
}

function renderSnippets() {
  const items = getFilteredSnippets();
  el.snippetsGrid.innerHTML = "";

  const tabNames = {
    public: "công khai còn hiệu lực",
    mine: "của bạn",
    all: "trong hệ thống",
  };
  el.listSummary.textContent = `Hiển thị ${items.length} / ${state.snippets.length} snippet ${tabNames[state.activeTab] || ""}`.trim();

  if (items.length === 0) {
    el.snippetsEmpty.classList.remove("hidden");
    el.emptyTitle.textContent = state.filterQuery
      ? "Không tìm thấy snippet khớp bộ lọc."
      : "Chưa có snippet nào trong mục này.";
    el.emptyDesc.textContent = state.filterQuery
      ? "Thử xóa từ khóa tìm kiếm hoặc chuyển sang tab khác."
      : "Nhấn '+ Tạo Snippet' để thêm mới.";
    return;
  }

  el.snippetsEmpty.classList.add("hidden");

  const fragment = document.createDocumentFragment();
  for (const snippet of items) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "snippet-card";
    card.addEventListener("click", () => openSnippetDetail(snippet.id));

    const top = document.createElement("div");
    top.className = "card-top";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = snippet.title;

    const idPill = document.createElement("span");
    idPill.className = "card-id";
    idPill.textContent = snippet.id.length > 12 ? `${snippet.id.slice(0, 8)}...` : snippet.id;
    idPill.title = snippet.id;

    top.append(title, idPill);

    const badges = document.createElement("div");
    badges.className = "card-badges";
    badges.appendChild(
      snippet.isPrivate
        ? createBadge("Riêng tư", "badge-private")
        : createBadge("Công khai", "badge-public")
    );
    badges.appendChild(getStatusBadge(snippet));

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const authorSpan = document.createElement("span");
    authorSpan.textContent = `Tác giả: ${snippet.author}`;

    const viewsSpan = document.createElement("span");
    const maxViewsText = snippet.maxViews === null || snippet.maxViews === undefined ? "∞" : snippet.maxViews;
    viewsSpan.textContent = `Lượt xem: ${snippet.views} / ${maxViewsText}`;

    const expireSpan = document.createElement("span");
    expireSpan.textContent = `Hết hạn: ${formatDate(snippet.expiresAt)}`;

    meta.append(authorSpan, viewsSpan, expireSpan);
    card.append(top, badges, meta);
    fragment.appendChild(card);
  }

  el.snippetsGrid.appendChild(fragment);
}

async function loadSnippets() {
  let url = "/api/snippets";
  if (state.activeTab === "mine") {
    url = "/api/snippets?mine=true";
  } else if (state.activeTab === "all") {
    url = "/api/snippets?all=true";
  }

  const result = await apiFetch(url);
  if (!result.ok) {
    showToast(result.data?.message || "Không tải được danh sách snippet.", "error");
    state.snippets = [];
    renderSnippets();
    return;
  }

  state.snippets = Array.isArray(result.data?.data) ? result.data.data : [];
  renderSnippets();
}

async function loadMaintenanceStats() {
  const result = await apiFetch("/api/maintenance/stats");
  if (!result.ok) {
    showToast(result.data?.message || "Không tải được thống kê.", "error");
    return;
  }

  const stats = result.data?.data || {};
  el.statTotal.textContent = stats.total ?? "0";
  el.statActive.textContent = stats.active ?? "0";
  el.statPublic.textContent = stats.public ?? "0";
  el.statPrivate.textContent = stats.private ?? "0";
  el.statExpired.textContent = stats.expiredOrOverLimit ?? "0";
}

async function runCleanup() {
  if (!window.confirm("Bạn chắc chắn muốn xóa vĩnh viễn tất cả snippet đã hết hạn hoặc vượt giới hạn lượt xem?")) {
    return;
  }

  el.runCleanupBtn.disabled = true;
  try {
    const result = await apiFetch("/api/maintenance/cleanup", { method: "POST" });
    if (!result.ok) {
      showToast(result.data?.message || "Cleanup thất bại.", "error");
      return;
    }

    const report = result.data?.report;
    renderCleanupReport(report);
    showToast(`Đã dọn dẹp ${report?.removedCount ?? 0} snippet.`, "success");
    await loadMaintenanceStats();
  } finally {
    el.runCleanupBtn.disabled = false;
  }
}

function renderCleanupReport(report) {
  if (!report) return;
  el.cleanupReportContainer.innerHTML = "";
  el.cleanupReportContainer.classList.remove("hidden");

  const summary = document.createElement("div");
  summary.className = "cleanup-summary";

  const timeEl = document.createElement("span");
  timeEl.textContent = `Thời gian: ${formatDate(report.timestamp)}`;
  const removedEl = document.createElement("strong");
  removedEl.textContent = `Đã xóa: ${report.removedCount}`;
  const remainingEl = document.createElement("span");
  remainingEl.textContent = `Còn lại: ${report.remainingCount}`;

  summary.append(timeEl, removedEl, remainingEl);
  el.cleanupReportContainer.appendChild(summary);

  if (!report.removedSnippets || report.removedSnippets.length === 0) {
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent = "Không có snippet nào cần dọn dẹp.";
    el.cleanupReportContainer.appendChild(note);
    return;
  }

  const list = document.createElement("ul");
  list.className = "cleanup-list";

  for (const item of report.removedSnippets) {
    const li = document.createElement("li");
    li.className = "cleanup-item";

    const left = document.createElement("span");
    left.textContent = `${item.title} (${item.id}) — tác giả: ${item.author}`;

    const reasonBadge = createBadge(
      item.reason === "expired" ? "Hết hạn" : "Vượt maxViews",
      item.reason === "expired" ? "badge-expired" : "badge-maxviews"
    );

    li.append(left, reasonBadge);
    list.appendChild(li);
  }

  el.cleanupReportContainer.appendChild(list);
}

async function loadCurrentView() {
  updateTabStyles();
  if (state.activeTab === "maintenance") {
    await loadMaintenanceStats();
  } else {
    await loadSnippets();
  }
}

async function openSnippetDetail(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId) return;

  state.activeSnippet = null;
  el.detailTitle.textContent = `Snippet: ${cleanId}`;
  el.detailBadges.innerHTML = "";
  el.detailLoading.classList.remove("hidden");
  el.detailError.classList.add("hidden");
  el.detailErrorAuthAction.classList.add("hidden");
  el.detailContentWrap.classList.add("hidden");
  el.editSnippetBtn.classList.add("hidden");
  el.deleteSnippetBtn.classList.add("hidden");
  openModal(el.detailModal);

  const result = await apiFetch(`/api/snippets/${encodeURIComponent(cleanId)}`);
  el.detailLoading.classList.add("hidden");

  if (!result.ok) {
    let msg = result.data?.message || `Không thể mở snippet (HTTP ${result.status}).`;
    if (result.status === 410) {
      msg =
        result.data?.reason === "expired"
          ? `410 Gone — Snippet đã hết hạn (${msg}).`
          : `410 Gone — Snippet đã vượt giới hạn lượt xem (${msg}).`;
    }
    el.detailErrorMsg.textContent = msg;
    el.detailError.classList.remove("hidden");
    if (result.status === 401) {
      el.detailErrorAuthAction.classList.remove("hidden");
    }
    return;
  }

  const snippet = result.data?.data;
  if (!snippet) return;
  state.activeSnippet = snippet;

  el.detailTitle.textContent = snippet.title;
  el.detailBadges.appendChild(
    snippet.isPrivate
      ? createBadge("Riêng tư", "badge-private")
      : createBadge("Công khai", "badge-public")
  );
  el.detailBadges.appendChild(createBadge("Đang hoạt động", "badge-active"));

  el.detailMetaGrid.innerHTML = "";
  const metaItems = [
    ["ID", snippet.id],
    ["Tác giả", snippet.author],
    ["Ngày tạo", formatDate(snippet.createdAt)],
    ["Hết hạn", formatDate(snippet.expiresAt)],
  ];

  for (const [label, value] of metaItems) {
    const box = document.createElement("div");
    box.className = "meta-box";
    const lbl = document.createElement("span");
    lbl.className = "meta-box-label";
    lbl.textContent = label;
    const val = document.createElement("span");
    val.className = "meta-box-value";
    val.textContent = value;
    box.append(lbl, val);
    el.detailMetaGrid.appendChild(box);
  }

  if (snippet.maxViews !== null && snippet.maxViews !== undefined) {
    el.detailViewsProgressWrap.classList.remove("hidden");
    el.detailViewsText.textContent = `${snippet.views} / ${snippet.maxViews}`;
    const pct = snippet.maxViews > 0 ? Math.min(100, (snippet.views / snippet.maxViews) * 100) : 100;
    el.detailViewsBar.style.width = `${pct}%`;
    el.detailViewsBar.classList.toggle("warn", pct >= 85);
  } else {
    el.detailViewsProgressWrap.classList.add("hidden");
  }

  el.detailCode.textContent = snippet.content ?? "";
  el.detailContentWrap.classList.remove("hidden");

  const canModify =
    state.currentUser &&
    (state.currentUser.username === snippet.author || state.currentUser.role === "admin");

  el.editSnippetBtn.classList.toggle("hidden", !canModify);
  el.deleteSnippetBtn.classList.toggle("hidden", !canModify);

  // Cập nhật lại danh sách hiện tại để phản ánh views mới tăng
  if (state.activeTab !== "maintenance") {
    loadSnippets();
  }
}

function updateContentByteCounter() {
  const bytes = new TextEncoder().encode(el.snippetContentInput.value).length;
  el.contentByteCounter.textContent = `${bytes.toLocaleString("en-US")} / ${MAX_CONTENT_BYTES.toLocaleString("en-US")} bytes (10KB)`;
  el.contentByteCounter.classList.toggle("over", bytes > MAX_CONTENT_BYTES);
}

function openCreateForm() {
  if (!state.currentUser) {
    showToast("Vui lòng đăng nhập API Key trước khi tạo snippet.", "error");
    openModal(el.authModal);
    return;
  }

  state.editingSnippetId = null;
  el.formModalTitle.textContent = "Tạo Snippet mới";
  el.formSubmitBtn.textContent = "Tạo Snippet";
  el.snippetTitleInput.value = "";
  el.snippetContentInput.value = "";
  el.snippetMaxviewsInput.value = "";
  el.snippetExpiresInput.value = "";
  el.snippetPrivateInput.checked = false;
  el.formError.classList.add("hidden");
  updateContentByteCounter();
  openModal(el.formModal);
  el.snippetTitleInput.focus();
}

function openEditForm(snippet) {
  state.editingSnippetId = snippet.id;
  el.formModalTitle.textContent = `Chỉnh sửa: ${snippet.title}`;
  el.formSubmitBtn.textContent = "Lưu thay đổi";
  el.snippetTitleInput.value = snippet.title || "";
  el.snippetContentInput.value = snippet.content || "";
  el.snippetMaxviewsInput.value =
    snippet.maxViews === null || snippet.maxViews === undefined ? "" : String(snippet.maxViews);
  el.snippetExpiresInput.value = toDatetimeLocalValue(snippet.expiresAt);
  el.snippetPrivateInput.checked = Boolean(snippet.isPrivate);
  el.formError.classList.add("hidden");
  updateContentByteCounter();
  closeModal(el.detailModal);
  openModal(el.formModal);
}

async function handleFormSubmit(event) {
  event.preventDefault();
  el.formError.classList.add("hidden");

  const title = el.snippetTitleInput.value;
  const content = el.snippetContentInput.value;
  const maxViewsRaw = el.snippetMaxviewsInput.value.trim();
  const expiresRaw = el.snippetExpiresInput.value.trim();
  const isPrivate = el.snippetPrivateInput.checked;

  const payload = {
    title,
    content,
    isPrivate,
    maxViews: maxViewsRaw === "" ? null : Number(maxViewsRaw),
    expiresAt: expiresRaw === "" ? null : new Date(expiresRaw).toISOString(),
  };

  const isEdit = Boolean(state.editingSnippetId);
  const url = isEdit
    ? `/api/snippets/${encodeURIComponent(state.editingSnippetId)}`
    : "/api/snippets";
  const method = isEdit ? "PUT" : "POST";

  el.formSubmitBtn.disabled = true;
  try {
    const result = await apiFetch(url, {
      method,
      body: JSON.stringify(payload),
    });

    if (!result.ok) {
      el.formError.textContent = result.data?.message || "Không thể lưu snippet.";
      el.formError.classList.remove("hidden");
      return;
    }

    closeModal(el.formModal);
    showToast(isEdit ? "Đã cập nhật snippet." : "Đã tạo snippet mới.", "success");
    await loadCurrentView();
  } finally {
    el.formSubmitBtn.disabled = false;
  }
}

async function handleDeleteActiveSnippet() {
  const snippet = state.activeSnippet;
  if (!snippet) return;

  if (!window.confirm(`Bạn chắc chắn muốn xóa snippet "${snippet.title}" (${snippet.id})?`)) {
    return;
  }

  el.deleteSnippetBtn.disabled = true;
  try {
    const result = await apiFetch(`/api/snippets/${encodeURIComponent(snippet.id)}`, {
      method: "DELETE",
    });

    if (!result.ok) {
      showToast(result.data?.message || "Không thể xóa snippet.", "error");
      return;
    }

    closeModal(el.detailModal);
    showToast("Đã xóa snippet.", "success");
    await loadCurrentView();
  } finally {
    el.deleteSnippetBtn.disabled = false;
  }
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`Đã sao chép ${label}.`, "success");
  } catch {
    showToast("Trình duyệt không cho phép tự động sao chép.", "error");
  }
}

function bindEvents() {
  el.brandHome.addEventListener("click", (e) => {
    e.preventDefault();
    state.activeTab = "public";
    loadCurrentView();
  });

  el.openByIdForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = el.openIdInput.value.trim();
    if (id) {
      openSnippetDetail(id);
    }
  });

  el.openAuthBtn.addEventListener("click", () => {
    el.authError.classList.add("hidden");
    el.customApiKeyInput.value = state.apiKey;
    openModal(el.authModal);
  });

  for (const btn of document.querySelectorAll(".quick-account-btn")) {
    btn.addEventListener("click", () => {
      setApiKeyAndVerify(btn.dataset.key || "");
    });
  }

  el.customAuthForm.addEventListener("submit", (e) => {
    e.preventDefault();
    setApiKeyAndVerify(el.customApiKeyInput.value);
  });

  el.newSnippetBtn.addEventListener("click", openCreateForm);

  for (const tabBtn of el.tabs) {
    tabBtn.addEventListener("click", () => {
      state.activeTab = tabBtn.dataset.tab;
      loadCurrentView();
    });
  }

  el.filterInput.addEventListener("input", () => {
    state.filterQuery = el.filterInput.value;
    renderSnippets();
  });

  el.refreshBtn.addEventListener("click", () => loadCurrentView());
  el.refreshStatsBtn.addEventListener("click", () => loadMaintenanceStats());
  el.runCleanupBtn.addEventListener("click", () => runCleanup());

  el.detailLoginBtn.addEventListener("click", () => {
    closeModal(el.detailModal);
    openModal(el.authModal);
  });

  el.copyIdBtn.addEventListener("click", () => {
    if (state.activeSnippet) copyText(state.activeSnippet.id, "ID");
  });

  el.copyContentBtn.addEventListener("click", () => {
    if (state.activeSnippet) copyText(state.activeSnippet.content || "", "nội dung");
  });

  el.editSnippetBtn.addEventListener("click", () => {
    if (state.activeSnippet) openEditForm(state.activeSnippet);
  });

  el.deleteSnippetBtn.addEventListener("click", handleDeleteActiveSnippet);

  el.snippetContentInput.addEventListener("input", updateContentByteCounter);
  el.snippetForm.addEventListener("submit", handleFormSubmit);

  for (const presetBtn of document.querySelectorAll(".preset-btn")) {
    presetBtn.addEventListener("click", () => {
      const hoursStr = presetBtn.dataset.hours;
      if (!hoursStr) {
        el.snippetExpiresInput.value = "";
        return;
      }
      const target = new Date(Date.now() + Number(hoursStr) * 3600 * 1000);
      el.snippetExpiresInput.value = toDatetimeLocalValue(target.toISOString());
    });
  }

  for (const closeBtn of document.querySelectorAll("[data-close-modal]")) {
    closeBtn.addEventListener("click", () => {
      const modalId = closeBtn.dataset.closeModal;
      const modalEl = document.getElementById(modalId);
      if (modalEl) closeModal(modalEl);
    });
  }

  for (const backdrop of document.querySelectorAll(".modal-backdrop")) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        closeModal(backdrop);
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllModals();
    }
  });
}

async function init() {
  bindEvents();
  await verifyStoredAuth();
  await loadCurrentView();
}

init();
