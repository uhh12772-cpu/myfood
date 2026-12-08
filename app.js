const CONFIG = {
  supabaseUrl: "https://fmiofxxamaikydeysmly.supabase.co",
  restUrl: "https://fmiofxxamaikydeysmly.supabase.co/rest/v1",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZtaW9meHhhbWFpa3lkZXlzbWx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg3NjU5OTUsImV4cCI6MjEwNDM0MTk5NX0.qPl6aYpQr2-DRph1s1IbClKJQALvwUE3OnkSmJMra10",
  bucket: "dish-images",
  adminUsername: "admin",
  turnstileSiteKey: window.CANTEEN_SECURITY_CONFIG?.turnstileSiteKey || ""
};

const ADMIN_STATE_KEY = "dish-menu-supabase-admin-v1";
const VISITOR_KEY = "dish-menu-visitor-key-v1";
const VOTER_GROUP_KEY = "dish-menu-voter-group-v1";
const DEVICE_VISIT_SESSION_KEY = "dish-menu-device-visit-v1";
const SECURE_ACTION_SESSION_KEY = "dish-menu-secure-action-session-v1";
const DISH_ADMIN_SESSION_KEY = "dish-menu-admin-write-session-v1";
const DISH_COLUMNS = "id,name,restaurant_key,image_url,image_path,mime_type,vote_count,created_at,updated_at";
const COMMENT_COLUMNS = "id,dish_id,content,like_count,created_at,updated_at";
const DISCUSSION_COLUMNS = "id,parent_id,content,restaurant_scope,like_count,visitor_key,created_at,updated_at";
const DISCUSSION_LEGACY_COLUMNS = "id,parent_id,content,like_count,visitor_key,created_at,updated_at";
const DISH_CACHE_MS = 12000;
const DAILY_VOTE_LIMIT = 15;
const DISH_LIST_PAGE_SIZE = 20;
const RANKING_DISPLAY_LIMIT = 50;
const WEEKLY_COLUMNS = 16;
const WEEKLY_IMPORT_MAX_BYTES = 20 * 1024 * 1024;
const WEEKLY_OCR_TIMEOUT_MS = 90000;

const weekView = document.querySelector("#weekView");
const voteView = document.querySelector("#voteView");
const discussionView = document.querySelector("#discussionView");
const rankView = document.querySelector("#rankView");
const dislikeRankView = document.querySelector("#dislikeRankView");
const adminView = document.querySelector("#adminView");
const adminGrid = document.querySelector("#adminGrid");
const voteGrid = document.querySelector("#voteGrid");
const adminPagination = document.querySelector("#adminPagination");
const votePagination = document.querySelector("#votePagination");
const hotbaoRankList = document.querySelector("#hotbaoRankList");
const qilifangRankList = document.querySelector("#qilifangRankList");
const hotbaoDislikeRankList = document.querySelector("#hotbaoDislikeRankList");
const qilifangDislikeRankList = document.querySelector("#qilifangDislikeRankList");
const discussionList = document.querySelector("#discussionList");
const discussionMessage = document.querySelector("#discussionMessage");
const weeklyTable = document.querySelector("#weeklyTable");
const weeklyImportModal = document.querySelector("#weeklyImportModal");
const weeklyImportFile = document.querySelector("#weeklyImportFile");
const weeklyImportMessage = document.querySelector("#weeklyImportMessage");
const weeklyImportPreview = document.querySelector("#weeklyImportPreview");
const weeklyImportApply = document.querySelector("#weeklyImportApply");
const adminMessage = document.querySelector("#adminMessage");
const weeklyMessage = document.querySelector("#weeklyMessage");
const voteMessage = document.querySelector("#voteMessage");
const voteQuota = document.querySelector("#voteQuota");
const voterGroupButton = document.querySelector("#voterGroupButton");
const voterGroupModal = document.querySelector("#voterGroupModal");
const voterGroupForm = document.querySelector("#voterGroupForm");
const voterGroupMessage = document.querySelector("#voterGroupMessage");
const securityCheckModal = document.querySelector("#securityCheckModal");
const securityCheckMessage = document.querySelector("#securityCheckMessage");
const turnstileContainer = document.querySelector("#turnstileContainer");
const rankMessage = document.querySelector("#rankMessage");
const dislikeRankMessage = document.querySelector("#dislikeRankMessage");
const adminAnalyticsMessage = document.querySelector("#adminAnalyticsMessage");
const imagePreview = document.querySelector("#imagePreview");
const commentModal = document.querySelector("#commentModal");
const commentTitle = document.querySelector("#commentTitle");
const commentList = document.querySelector("#commentList");
const commentInput = document.querySelector("#commentInput");
const commentMessage = document.querySelector("#commentMessage");
const adminModal = document.querySelector("#adminModal");
const adminLoginMessage = document.querySelector("#adminLoginMessage");

let allDishes = [];
let dishCacheTime = 0;
let dishLoadPromise = null;
let selectedDishFile = null;
let selectedDishBlob = null;
let selectedDishMimeType = "image/jpeg";
let adminPasswordSession = "";
let bulkDishFiles = [];
let weeklyMenus = {};
let weeklyRestaurant = "hotbao";
let weeklyActiveMeal = "breakfast";
let weeklyImportResult = null;
let weeklyImportBusy = false;
let weeklyImportRunId = 0;
let voteStatus = {
  usedVotes: 0,
  remainingVotes: DAILY_VOTE_LIMIT,
  votedDishIds: new Set(),
  dislikedDishIds: new Set()
};
let voteRestaurant = "hotbao";
let votePage = 1;
let votePageDishes = [];
let voteLoadRunId = 0;
let adminPage = 1;
let adminPageDishes = [];
let adminSearchTimer = null;
let activeCommentDish = null;
let currentView = "vote";
let rankingMode = "biweekly";
let rankingLoadRunId = 0;
let dislikeRankingMode = "biweekly";
let dislikeRankingLoadRunId = 0;
const turnstileWidgets = new Map();
let pendingSecurityCheck = null;

const restaurants = [
  { id: "hotbao", label: "303荷特宝" },
  { id: "qilifang", label: "299七立方" }
];

const days = [
  { id: "monday", value: 1, label: "星期一" },
  { id: "tuesday", value: 2, label: "星期二" },
  { id: "wednesday", value: 3, label: "星期三" },
  { id: "thursday", value: 4, label: "星期四" },
  { id: "friday", value: 5, label: "星期五" }
];

const meals = [
  { id: "breakfast", label: "早餐" },
  { id: "lunch", label: "午餐" },
  { id: "dinner", label: "晚餐" }
];

const menuNameLexicon = [
  "蒜泥白肉", "猪肉炖粉条", "宫保鸡丁", "红烧鸭块", "番茄牛腩", "蒸广东腊肠", "雪菜蒸小黄鱼", "酸菜鱼",
  "水煮肉片", "黄焖鸡", "黑椒牛柳", "干锅牛腩", "红烧狮子头", "咖喱鸡块", "土豆烧牛肉", "干煎带鱼",
  "菠萝咕咾肉", "大盘鸡", "水煮牛肉", "虾仁土鸡蛋", "腐竹红烧肉", "盐水鸭", "红烧牛腩", "鱼香肉丝",
  "干锅千页豆腐", "咸肉冬瓜", "土豆丝炒肉丝", "黄瓜炒蛋", "干锅花菜", "包菜肉片", "青椒毛豆肉丝",
  "肉末茄子", "小葱炒蛋", "双菇肉片", "肉末豆腐", "番茄炒蛋", "肉末小土豆", "包菜粉丝炒蛋",
  "白木耳炒肉片", "木须肉", "芹菜香干", "葱油芋艿", "蒜泥青菜", "豆豉油麦菜", "酸辣海带丝",
  "酸辣大白菜", "清炒莴菜", "包菜粉丝", "葱油南瓜", "五香素鸡", "黄豆芽炒油方", "酸辣土豆丝",
  "清炒生菜", "韭菜银芽", "冬瓜扁尖", "芥菜豆腐羹", "榨菜肉丝汤", "丝瓜蛋汤", "海带玉米汤",
  "冬瓜排骨汤", "菌菇汤", "鸭血豆腐羹", "酸辣汤", "鱼头豆腐汤", "番茄蛋汤", "绿豆汤", "红枣南瓜汤",
  "红枣银耳羹", "水果甜汤", "酒酿小圆子", "肉丝炒年糕", "关东煮", "黑胡椒猪扒饭", "麻辣香锅",
  "鸡米花", "海苔牛肉炒饭", "上校鸡块", "冬阴功汤米粉", "山药", "蒸土豆", "白玉米", "南瓜",
  "蒸黄豆", "紫薯", "红薯", "五香花生", "毛芋艿", "五常米饭", "杂粮饭", "藜麦饭", "奶黄包",
  "鸡蛋羹", "刀切馒头", "红糖发糕", "春卷", "红糖馒头", "豆沙包", "黑糖米糕", "桂花糕",
  "海鲜炒粉丝", "酸奶", "梨", "橘子", "冰糖雪梨", "苹果", "水蜜桃汁"
];

const nonDishWords = new Set([
  "今天", "明天", "本周", "菜单", "菜品", "菜名", "早餐", "午餐", "晚餐", "早饭", "午饭", "晚饭",
  "星期一", "星期二", "星期三", "星期四", "星期五", "周一", "周二", "周三", "周四", "周五",
  "安排", "供应", "包括", "如下", "学生", "老师", "水果", "饮料", "主食", "汤品"
]);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function createEmptyWeeklyMenu() {
  return Object.fromEntries(days.map((day) => [
    day.id,
    Object.fromEntries(meals.map((meal) => [meal.id, [""]]))
  ]));
}

function createEmptyWeeklyMenus() {
  return Object.fromEntries(restaurants.map((restaurant) => [restaurant.id, createEmptyWeeklyMenu()]));
}

function restaurantLabel(restaurantKey) {
  return restaurants.find((restaurant) => restaurant.id === restaurantKey)?.label || "303荷特宝";
}

function normalizeForDishMatch(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\u3400-\u9fffa-z0-9]/gi, "");
}

function isAdmin() {
  return sessionStorage.getItem(ADMIN_STATE_KEY) === "yes" && Boolean(adminPasswordSession);
}

function getAdminPassword() {
  return adminPasswordSession;
}

function setAdmin(value, password = "") {
  adminPasswordSession = value ? String(password || "") : "";
  if (value && adminPasswordSession) sessionStorage.setItem(ADMIN_STATE_KEY, "yes");
  else {
    sessionStorage.removeItem(ADMIN_STATE_KEY);
    sessionStorage.removeItem(DISH_ADMIN_SESSION_KEY);
  }
  updateAdminState();
}

function updateAdminState() {
  const adminLoginButton = document.querySelector("#adminLoginButton");
  const adminLogoutButton = document.querySelector("#adminLogoutButton");
  const adminStatusText = document.querySelector("#adminStatusText");
  document.querySelectorAll("[data-admin-only]").forEach((element) => {
    element.classList.toggle("hidden", !isAdmin());
  });
  if (isAdmin()) {
    adminLoginButton.textContent = "管理员已登录";
    adminStatusText.textContent = "管理员模式已开启，可查看统计、删除意见、管理菜品和执行批量操作。";
    adminLogoutButton.classList.remove("hidden");
  } else {
    adminLoginButton.textContent = "管理员登录";
    adminStatusText.textContent = "普通用户凭录入口令每天最多新增5个菜品；单个删除和批量上传仅限管理员。";
    adminLogoutButton.classList.add("hidden");
  }
}

function createId(prefix = "item") {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getVisitorKey() {
  let key = localStorage.getItem(VISITOR_KEY);
  if (!key) {
    key = createId("visitor");
    localStorage.setItem(VISITOR_KEY, key);
  }
  return key;
}

const voterGroupLabels = {
  G10: "G10",
  G11: "G11",
  G12: "G12",
  anonymous: "匿名"
};
let voterGroupResolver = null;

function getVoterGroup() {
  const value = localStorage.getItem(VOTER_GROUP_KEY) || "";
  return Object.prototype.hasOwnProperty.call(voterGroupLabels, value) ? value : "";
}

function updateVoterGroupButton() {
  if (!voterGroupButton) return;
  const value = getVoterGroup();
  voterGroupButton.textContent = value ? `信息筛查 · ${voterGroupLabels[value]}` : "信息筛查";
  voterGroupButton.setAttribute("aria-label", value ? `信息筛查，当前选择${voterGroupLabels[value]}` : "信息筛查，尚未选择");
}

function finishVoterGroupModal(value = "") {
  voterGroupModal.classList.add("hidden");
  const resolve = voterGroupResolver;
  voterGroupResolver = null;
  resolve?.(value);
}

function closeVoterGroupModal() {
  finishVoterGroupModal("");
}

function openVoterGroupModal(required = false) {
  voterGroupMessage.textContent = required
    ? "首次投票前，请先选择一个选项。"
    : "选择会保存在当前浏览器中，之后可以直接投票。";
  voterGroupForm.reset();
  const saved = getVoterGroup();
  if (saved) {
    const selected = voterGroupForm.querySelector(`input[name="voterGroup"][value="${saved}"]`);
    if (selected) selected.checked = true;
  }
  voterGroupModal.classList.remove("hidden");
  const firstOption = voterGroupForm.querySelector("input[name='voterGroup']");
  setTimeout(() => firstOption?.focus(), 0);
  return new Promise((resolve) => {
    voterGroupResolver = resolve;
  });
}

async function ensureVoterGroup() {
  const saved = getVoterGroup();
  return saved || openVoterGroupModal(true);
}

function formatCount(value) {
  return Number(value || 0).toLocaleString("zh-CN");
}

function detectDeviceType() {
  const userAgent = navigator.userAgent || "";
  const mobileUserAgent = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(userAgent);
  const compactTouchDevice = window.matchMedia?.("(pointer: coarse)").matches && window.innerWidth <= 1024;
  return mobileUserAgent || compactTouchDevice ? "mobile" : "web";
}

async function recordPageClick(pageKey) {
  try {
    await supabaseFetch("rpc/record_page_click", {
      method: "POST",
      body: JSON.stringify({ p_page_key: pageKey })
    });
  } catch {
    // Statistics must never block the page the visitor asked to open.
  }
}

async function recordDeviceVisit() {
  if (sessionStorage.getItem(DEVICE_VISIT_SESSION_KEY) === "yes") return;
  try {
    await supabaseFetch("rpc/record_device_visit", {
      method: "POST",
      body: JSON.stringify({ p_device_type: detectDeviceType() })
    });
    sessionStorage.setItem(DEVICE_VISIT_SESSION_KEY, "yes");
  } catch {
    // Leave the marker unset so setup failures can be retried on a later load.
  }
}

function renderAdminAnalytics(row = {}) {
  const values = {
    totalPageClicks: row.total_page_clicks,
    mobileVisits: row.mobile_visits,
    webVisits: row.web_visits,
    totalLikes: row.total_likes,
    g10Votes: row.g10_votes,
    g11Votes: row.g11_votes,
    g12Votes: row.g12_votes,
    anonymousVotes: row.anonymous_votes,
    g10Dislikes: row.g10_dislikes,
    g11Dislikes: row.g11_dislikes,
    g12Dislikes: row.g12_dislikes,
    anonymousDislikes: row.anonymous_dislikes
  };
  Object.entries(values).forEach(([id, value]) => {
    const target = document.querySelector(`#${id}`);
    if (target) target.textContent = formatCount(value);
  });
}

async function fetchAdminAnalytics(password) {
  let adminSessionToken = sessionStorage.getItem(DISH_ADMIN_SESSION_KEY) || "";
  let payload;
  if (!adminSessionToken) {
    const turnstileToken = await requestTurnstileToken("dish_admin");
    payload = await dishImageFunctionFetch({
      method: "POST",
      body: JSON.stringify({
        action: "adminLogin",
        visitorKey: getVisitorKey(),
        adminPassword: password,
        turnstileToken
      })
    });
    adminSessionToken = String(payload?.adminSessionToken || "");
    if (!adminSessionToken) throw new Error("administrator session was not issued");
    sessionStorage.setItem(DISH_ADMIN_SESSION_KEY, adminSessionToken);
  } else {
    try {
      payload = await dishImageFunctionFetch({
        method: "POST",
        body: JSON.stringify({
          action: "adminAnalytics",
          visitorKey: getVisitorKey(),
          adminSessionToken,
          adminPassword: password
        })
      });
    } catch (error) {
      if (error?.status !== 401) throw error;
      sessionStorage.removeItem(DISH_ADMIN_SESSION_KEY);
      return fetchAdminAnalytics(password);
    }
  }
  const rows = Array.isArray(payload?.rows) ? payload.rows : [];
  return rows[0] || payload?.rows || {};
}

async function loadAdminAnalytics() {
  if (!isAdmin()) return;
  const refreshButton = document.querySelector("#refreshAdminAnalytics");
  refreshButton.disabled = true;
  adminAnalyticsMessage.textContent = "正在加载统计...";
  try {
    const row = await fetchAdminAnalytics(getAdminPassword());
    renderAdminAnalytics(row || {});
    const hasVoterGroupStats = [
      "g10_votes", "g11_votes", "g12_votes", "anonymous_votes",
      "g10_dislikes", "g11_dislikes", "g12_dislikes", "anonymous_dislikes"
    ]
      .every((key) => Object.prototype.hasOwnProperty.call(row || {}, key));
    adminAnalyticsMessage.textContent = hasVoterGroupStats
      ? "统计数据已更新。"
      : "投票或不满意统计尚未启用，请先执行 new/supabase-dish-dislike-update.sql。";
  } catch (error) {
    adminAnalyticsMessage.textContent = friendlyError(error);
  } finally {
    refreshButton.disabled = false;
  }
}

function openAdminModal() {
  adminLoginMessage.textContent = "";
  document.querySelector("#adminLoginForm").reset();
  adminModal.classList.remove("hidden");
  document.querySelector("#adminUsername").focus();
}

function encodeStoragePath(path) {
  return String(path).split("/").map(encodeURIComponent).join("/");
}

function publicImageUrl(path) {
  if (!path) return "";
  return `${CONFIG.supabaseUrl}/storage/v1/object/public/${CONFIG.bucket}/${encodeStoragePath(path)}`;
}

function normalizeDish(row) {
  const imagePath = row.image_path || "";
  return {
    id: row.id,
    name: row.name || "",
    restaurantKey: row.restaurant_key || "hotbao",
    imageUrl: row.image_url || publicImageUrl(imagePath),
    imagePath,
    mimeType: row.mime_type || "",
    voteCount: Number(row.vote_count || 0),
    regularVoteCount: Number(row.regular_vote_count || row.regularVoteCount || 0),
    dislikeVoteCount: Number(row.dislike_vote_count || row.dislikeVoteCount || 0),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
    topComment: row.topComment || null
  };
}

function dishUniquenessKey(dish) {
  return `${dish.restaurantKey}::${String(dish.name || "").trim().toLocaleLowerCase("zh-CN")}`;
}

function countDuplicateDishes(dishes) {
  const seen = new Set();
  return dishes.reduce((count, dish) => {
    const key = dishUniquenessKey(dish);
    if (!key.endsWith("::") && seen.has(key)) return count + 1;
    seen.add(key);
    return count;
  }, 0);
}

function normalizeComment(row) {
  return {
    id: row.id,
    dishId: row.dish_id,
    content: row.content || "",
    likeCount: Number(row.like_count || 0),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString()
  };
}

function friendlyError(error) {
  const message = String(error?.message || error || "");
  if (/dish image upload failed|dish image deletion failed|image service is not configured|requested function.*not found|functions\/v1\/dish-images/i.test(message)) {
    return "菜品图片安全服务不可用，请确认已部署 dish-images Edge Function，并执行 Storage 安全升级 SQL。";
  }
  if (/only JPEG, PNG and WebP|no larger than 12 MB/i.test(message)) {
    return "图片只支持 JPEG、PNG、WebP 格式，且不能超过12MB。";
  }
  if (/OCR_TIMEOUT/i.test(message)) {
    return "图片识别超过 90 秒，请检查网络后重试，或换用更清晰、尺寸更小的图片。";
  }
  if (/OCR_MODEL|traineddata|language data/i.test(message)) {
    return "中文 OCR 模型加载失败，请确认已上传 tessdata/chi_sim.traineddata.gz，然后刷新页面重试。";
  }
  if (/image_blob|violates row-level security|row-level security|permission denied|storage/i.test(message)) {
    return "Supabase 权限或图片字段还没准备好，请先执行 new/supabase-direct-setup.sql。";
  }
  if (/dishes_restaurant_name_uq/i.test(message)) {
    return "数据库还保留旧的同名唯一约束，请先执行更新后的管理员去重 SQL，之后即可重复上传菜品。";
  }
  if (/duplicate key|unique constraint/i.test(message)) {
    return "菜品保存时遇到数据库约束，请刷新页面后重试；如仍失败，请检查 Supabase 升级脚本是否已执行。";
  }
  if (/admin_delete_dish_comment/i.test(message)) {
    return "菜品评论管理员删除功能还没有升级，请先执行 new/supabase-dish-comment-admin-delete.sql。";
  }
  if (/discussion_comment_likes|admin_delete_discussion_comment/i.test(message)) {
    return "意见区点赞和管理员删除功能还没有升级，请先执行 new/supabase-discussion-update.sql。";
  }
  if (/site_analytics|record_page_click|record_device_visit|get_admin_analytics/i.test(message)) {
    return "网站统计功能还没有升级，请先执行 new/supabase-analytics-update.sql。";
  }
  if (/restaurant_scope|p_restaurant_scope/i.test(message)) {
    return "意见交流餐厅标签还没有升级，请先执行 new/supabase-discussion-tags.sql。";
  }
  if (/get_dish_ranking|get_biweekly_dish_ranking/i.test(message)) {
    return "好吃榜和踩榜数据库函数还没有升级，请重新执行 new/supabase-biweekly-ranking.sql。";
  }
  if (/get_dish_vote_totals/i.test(message)) {
    return "菜品累计普通票和不满意票统计还没有升级，请执行 new/supabase-dish-vote-totals.sql。";
  }
  if (/dish submission password invalid/i.test(message)) {
    return "菜品录入口令不正确。";
  }
  if (/dish submission daily limit reached/i.test(message)) {
    return "当前用户今天已经录入5个菜品，请明天再试。";
  }
  if (/dish submission burst limit reached/i.test(message)) {
    return "短时间新增菜品过多，系统已暂停普通用户录入，请稍后再试。";
  }
  if (/administrator session/i.test(message)) {
    return "管理员安全会话已失效，请退出管理员模式后重新登录。";
  }
  if (/dish image already used/i.test(message)) {
    return "这张图片已经绑定到其他菜品，请重新选择图片。";
  }
  if (/create_dish_submission|admin_create_dish/i.test(message)) {
    return "菜品录入安全功能尚未升级，请执行 new/supabase-dish-submission-protection.sql。";
  }
  if (/secure action service is not configured|Turnstile Site Key/i.test(message)) {
    return "投票安全服务尚未配置，请先部署 canteen-actions Edge Function 并配置 Turnstile。";
  }
  if (/\b110200\b/.test(message)) {
    return "当前访问域名未加入 Cloudflare Turnstile，请检查 Widget 的 Hostname 设置。";
  }
  if (/\b110100\b|\b110110\b/.test(message)) {
    return "Cloudflare Turnstile Site Key 无效，请检查 security-config.js。";
  }
  if (/\b(?:300|600)\d{3}\b/.test(message)) {
    return "Cloudflare 安全挑战暂时失败，请稍等后重试，并避免连续触发验证。";
  }
  if (/private_(get_vote_status|rate_dish|add_dish_comment|like_dish_comment|add_discussion_comment|like_discussion_comment)|安全服务请求失败 \(404\)/i.test(message)) {
    return "投票安全数据库函数尚未部署，请先执行 new/supabase-secure-actions.sql。";
  }
  if (/human verification|security session/i.test(message)) {
    return "安全验证未通过或已过期，请重新验证后再试。";
  }
  if (/action request too fast/i.test(message)) {
    return "操作过于频繁，请稍等几秒后再试。";
  }
  if (/dish minute vote limit/i.test(message)) {
    return "该菜品一分钟内投票过于集中，系统已暂停接收，请稍后再试。";
  }
  if (/dish ten minute vote limit|network dish vote limit|network actor rotation limit/i.test(message)) {
    return "该菜品短时间投票来源异常集中，系统已暂时拒绝新票，请10分钟后再试。";
  }
  if (/dish hourly vote limit/i.test(message)) {
    return "该菜品本小时投票异常集中，系统已暂停接收，请稍后再试。";
  }
  if (/dish daily vote limit/i.test(message)) {
    return "该菜品今日投票已达到安全上限，系统已停止接收新票。";
  }
  if (/hourly action limit|daily action limit|network .*limit|target action burst/i.test(message)) {
    return "当前操作触发了安全频率限制，请稍后再试。";
  }
  if (/duplicate comment/i.test(message)) {
    return "相同评论已提交，请不要重复发布。";
  }
  if (/vote request too fast/i.test(message)) {
    return "操作太快，请至少等待3秒后再投下一票。";
  }
  if (/dish vote burst limit reached/i.test(message)) {
    return "该菜品短时间投票过于集中，系统已暂时拒绝投票，请10分钟后再试。";
  }
  if (/dish hourly vote limit reached/i.test(message)) {
    return "该菜品本小时投票异常集中，系统已暂停接收，请稍后再试。";
  }
  if (/dish daily vote limit reached/i.test(message)) {
    return "该菜品今日投票已达到安全上限，系统已停止接收新票。";
  }
  if (/p_vote_type|vote_type|rate_dish/i.test(message)) {
    return "菜品不满意投票功能还没有升级，请先执行 new/supabase-dish-dislike-update.sql。";
  }
  if (/p_voter_group|voter_group|vote_dish/i.test(message)) {
    return "投票年级记录功能还没有升级，请先执行 new/supabase-voter-group-update.sql。";
  }
  if (/get_vote_status/i.test(message)) {
    return "Supabase 投票函数还没创建，请先执行 new/supabase-feature-update.sql。";
  }
  if (/discussion_comments|add_discussion_comment|like_discussion_comment|restaurant_key|admin_delete|admin_clear|admin_deduplicate|function .* does not exist|Could not find the function/i.test(message)) {
    return "Supabase 餐厅分类和意见区还没升级，请先执行 new/supabase-restaurant-forum-update.sql。";
  }
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) {
    return "连接 Supabase 失败，请检查网络、Project URL、anon key 和 Supabase 项目状态。";
  }
  return message || "操作失败，请稍后重试。";
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function supabaseFetch(path, options = {}) {
  const url = path.startsWith("http") ? path : `${CONFIG.restUrl}/${path.replace(/^\/+/, "")}`;
  const headers = new Headers(options.headers || {});
  headers.set("apikey", CONFIG.anonKey);
  headers.set("Authorization", `Bearer ${CONFIG.anonKey}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...options, headers });
  const payload = await parseResponse(response);
  if (!response.ok) {
    const message = payload?.message || payload?.error || payload?.hint || response.statusText;
    throw new Error(message);
  }
  return payload;
}

async function secureActionRequest(body) {
  const headers = new Headers({ "Content-Type": "application/json" });
  headers.set("apikey", CONFIG.anonKey);
  headers.set("Authorization", `Bearer ${CONFIG.anonKey}`);
  const response = await fetch(`${CONFIG.supabaseUrl}/functions/v1/canteen-actions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body)
  });
  const payload = await parseResponse(response);
  if (!response.ok) {
    const error = new Error(payload?.error || payload?.message || `安全服务请求失败 (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function waitForTurnstileApi(timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const check = () => {
      if (window.turnstile?.render) {
        resolve(window.turnstile);
        return;
      }
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error("安全验证组件加载失败，请检查网络后重试。"));
        return;
      }
      window.setTimeout(check, 100);
    };
    check();
  });
}

function finishSecurityCheck(error, token = "", action = "") {
  const pending = pendingSecurityCheck;
  if (!pending) return;
  if (action && pending.action !== action) return;
  pendingSecurityCheck = null;
  if (pending.timeoutId) window.clearTimeout(pending.timeoutId);
  securityCheckModal.classList.add("hidden");
  if (error) pending.reject(error);
  else pending.resolve(token);
}

async function requestTurnstileToken(action = "canteen_access") {
  if (!CONFIG.turnstileSiteKey) {
    throw new Error("Turnstile Site Key is not configured");
  }
  if (pendingSecurityCheck) {
    if (pendingSecurityCheck.action === action) return pendingSecurityCheck.promise;
    throw new Error("security verification is already in progress");
  }

  let resolveToken;
  let rejectToken;
  const promise = new Promise((resolve, reject) => {
    resolveToken = resolve;
    rejectToken = reject;
  });
  pendingSecurityCheck = {
    action,
    promise,
    resolve: resolveToken,
    reject: rejectToken,
    timeoutId: window.setTimeout(() => {
      finishSecurityCheck(new Error("human verification timed out"), "", action);
    }, 45000)
  };
  securityCheckMessage.textContent = "正在加载安全验证...";
  securityCheckModal.classList.remove("hidden");

  try {
    const turnstile = await waitForTurnstileApi();
    securityCheckMessage.textContent = "请完成验证后继续。";

    for (const widget of turnstileWidgets.values()) {
      widget.container.hidden = widget.action !== action;
    }

    let widget = turnstileWidgets.get(action);
    if (!widget) {
      const container = document.createElement("div");
      container.className = "turnstile-action-widget";
      container.dataset.turnstileAction = action;
      turnstileContainer.appendChild(container);
      const options = {
        sitekey: CONFIG.turnstileSiteKey,
        action,
        theme: "auto",
        retry: "auto",
        "retry-interval": 3000,
        callback: (token) => finishSecurityCheck(null, token, action),
        "error-callback": (errorCode) => {
          const code = String(errorCode || "");
          if (/^(110600|110620|200500|3\d{5}|6\d{5})$/.test(code)) {
            securityCheckMessage.textContent = "安全验证暂时失败，正在自动重试...";
            return;
          }
          finishSecurityCheck(
            new Error(`human verification failed${code ? ` (${code})` : ""}`),
            "",
            action
          );
        },
        "expired-callback": () => finishSecurityCheck(
          new Error("human verification expired"),
          "",
          action
        )
      };
      widget = {
        action,
        container,
        id: turnstile.render(container, options)
      };
      turnstileWidgets.set(action, widget);
    } else {
      widget.container.hidden = false;
      turnstile.reset(widget.id);
    }
  } catch (error) {
    finishSecurityCheck(error, "", action);
  }
  return promise;
}

async function createSecureActionSession() {
  const turnstileToken = await requestTurnstileToken("canteen_access");
  const response = await secureActionRequest({
    action: "verify",
    visitorKey: getVisitorKey(),
    turnstileToken
  });
  const sessionToken = String(response?.data?.sessionToken || "");
  if (!sessionToken) throw new Error("security session was not issued");
  sessionStorage.setItem(SECURE_ACTION_SESSION_KEY, sessionToken);
  return sessionToken;
}

async function secureActionFetch(action, data = {}, options = {}) {
  const requireSession = options.requireSession !== false;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let sessionToken = "";
    if (requireSession) {
      sessionToken = sessionStorage.getItem(SECURE_ACTION_SESSION_KEY) || "";
      if (!sessionToken) sessionToken = await createSecureActionSession();
    }
    try {
      const response = await secureActionRequest({
        action,
        visitorKey: getVisitorKey(),
        sessionToken,
        ...data
      });
      return response?.data;
    } catch (error) {
      if (requireSession && error?.status === 401 && attempt === 0) {
        sessionStorage.removeItem(SECURE_ACTION_SESSION_KEY);
        continue;
      }
      throw error;
    }
  }
  throw new Error("security verification failed");
}

async function dishImageFunctionFetch(options = {}) {
  const url = `${CONFIG.supabaseUrl}/functions/v1/dish-images`;
  const headers = new Headers(options.headers || {});
  headers.set("apikey", CONFIG.anonKey);
  headers.set("Authorization", `Bearer ${CONFIG.anonKey}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(url, { ...options, headers });
  const payload = await parseResponse(response);
  if (!response.ok) {
    const message = payload?.message || payload?.error || `图片服务请求失败 (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function loadAllDishes(force = false) {
  const now = Date.now();
  if (!force && allDishes.length && now - dishCacheTime < DISH_CACHE_MS) return allDishes;
  if (dishLoadPromise) return dishLoadPromise;
  dishLoadPromise = (async () => {
    const rows = await supabaseFetch(`dishes?select=${DISH_COLUMNS}&order=created_at.desc&limit=5000`);
    allDishes = Array.isArray(rows) ? rows.map(normalizeDish).filter((dish) => dish.id && dish.name) : [];
    dishCacheTime = Date.now();
    return allDishes;
  })().finally(() => {
    dishLoadPromise = null;
  });
  return dishLoadPromise;
}

function filterDishes(dishes, name = "", sort = "", restaurantKey = "") {
  const query = normalizeForDishMatch(name);
  const filtered = dishes.filter((dish) =>
    (!query || normalizeForDishMatch(dish.name).includes(query))
    && (!restaurantKey || dish.restaurantKey === restaurantKey)
  );
  if (sort === "votes") {
    return [...filtered].sort((a, b) =>
      Number(b.voteCount || 0) - Number(a.voteCount || 0) ||
      a.name.localeCompare(b.name, "zh-CN")
    );
  }
  return [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function fetchDishes(name = "", sort = "", restaurantKey = "") {
  const dishes = await loadAllDishes();
  return filterDishes(dishes, name, sort, restaurantKey);
}

function findDishForName(name, restaurantKey = "") {
  const normalized = normalizeForDishMatch(name);
  if (!normalized) return null;
  const restaurantDishes = allDishes.filter((dish) => !restaurantKey || dish.restaurantKey === restaurantKey);
  const exact = restaurantDishes.find((dish) => normalizeForDishMatch(dish.name) === normalized);
  if (exact) return exact;
  return restaurantDishes
    .filter((dish) => {
      const dishName = normalizeForDishMatch(dish.name);
      return normalized.includes(dishName) || dishName.includes(normalized);
    })
    .sort((a, b) => normalizeForDishMatch(b.name).length - normalizeForDishMatch(a.name).length)[0] || null;
}

function pickTopComment(comments) {
  if (!comments.length) return null;
  const maxLikes = Math.max(...comments.map((comment) => Number(comment.likeCount || 0)));
  const candidates = comments.filter((comment) => Number(comment.likeCount || 0) === maxLikes);
  return candidates[Math.floor(Math.random() * candidates.length)] || null;
}

async function attachTopComments(dishes) {
  if (!dishes.length) return dishes;
  try {
    const rows = await supabaseFetch(`dish_comments?select=${COMMENT_COLUMNS}&order=like_count.desc,created_at.desc&limit=5000`);
    const grouped = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      const comment = normalizeComment(row);
      const bucket = grouped.get(comment.dishId) || [];
      bucket.push(comment);
      grouped.set(comment.dishId, bucket);
    }
    return dishes.map((dish) => ({ ...dish, topComment: pickTopComment(grouped.get(dish.id) || []) }));
  } catch {
    return dishes;
  }
}

async function attachDishVoteTotals(dishes) {
  if (!dishes.length) return dishes;
  const rows = await supabaseFetch("rpc/get_dish_vote_totals", {
    method: "POST",
    body: JSON.stringify({})
  });
  const totalsByDish = new Map(
    (Array.isArray(rows) ? rows : []).map((row) => [
      row.dish_id,
      {
        regularVoteCount: Number(row.regular_vote_count || 0),
        dislikeVoteCount: Number(row.dislike_vote_count || 0)
      }
    ])
  );
  return dishes.map((dish) => ({
    ...dish,
    ...(totalsByDish.get(dish.id) || { regularVoteCount: 0, dislikeVoteCount: 0 })
  }));
}

function renderDishImage(dish) {
  return dish.imageUrl
    ? `<img src="${escapeHtml(dish.imageUrl)}" alt="${escapeHtml(dish.name)}" />`
    : `<div class="image-fallback">暂无图片</div>`;
}

function renderCards(target, dishes, emptyText, options = {}) {
  target.innerHTML = dishes.length
    ? dishes.map((dish) => `
      <article class="dish-card">
        ${renderDishImage(dish)}
        <div class="dish-info">
          <div><h3>${escapeHtml(dish.name)}</h3><span class="restaurant-badge">${restaurantLabel(dish.restaurantKey)}</span></div>
          <span>${new Date(dish.createdAt).toLocaleDateString("zh-CN")}</span>
        </div>
        ${options.deleteButton ? `
          <div class="card-actions">
            <span>${Number(dish.voteCount || 0)} 票</span>
            <button class="danger delete-dish" type="button" data-id="${escapeHtml(dish.id)}">删除</button>
          </div>` : ""}
      </article>`).join("")
    : `<div class="empty-state">${escapeHtml(emptyText)}</div>`;

  if (options.deleteButton) {
    target.querySelectorAll(".delete-dish").forEach((button) => {
      button.addEventListener("click", () => deleteDish(button.dataset.id, button));
    });
  }
}

function paginationPageItems(currentPage, totalPages) {
  const visiblePages = new Set([1, totalPages]);
  for (let page = currentPage - 2; page <= currentPage + 2; page += 1) {
    if (page >= 1 && page <= totalPages) visiblePages.add(page);
  }
  const sortedPages = [...visiblePages].sort((a, b) => a - b);
  const items = [];
  sortedPages.forEach((page, index) => {
    if (index && page - sortedPages[index - 1] > 1) items.push("ellipsis");
    items.push(page);
  });
  return items;
}

function renderPagination(target, totalItems, currentPage, onPageChange) {
  const totalPages = Math.max(1, Math.ceil(totalItems / DISH_LIST_PAGE_SIZE));
  if (totalPages <= 1) {
    target.innerHTML = "";
    target.classList.add("hidden");
    return;
  }

  const pageButtons = paginationPageItems(currentPage, totalPages).map((item) => item === "ellipsis"
    ? '<span class="pagination-ellipsis" aria-hidden="true">...</span>'
    : `<button class="pagination-page${item === currentPage ? " active" : ""}" type="button" data-page="${item}" aria-label="第 ${item} 页" ${item === currentPage ? 'aria-current="page"' : ""}>${item}</button>`
  ).join("");

  target.classList.remove("hidden");
  target.innerHTML = `
    <span class="pagination-summary">第 ${currentPage} / ${totalPages} 页，共 ${totalItems} 条</span>
    <div class="pagination-buttons">
      <button class="pagination-page pagination-arrow" type="button" data-page="${currentPage - 1}" aria-label="上一页" title="上一页" ${currentPage <= 1 ? "disabled" : ""}>‹</button>
      ${pageButtons}
      <button class="pagination-page pagination-arrow" type="button" data-page="${currentPage + 1}" aria-label="下一页" title="下一页" ${currentPage >= totalPages ? "disabled" : ""}>›</button>
    </div>`;
  target.querySelectorAll("button[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      const page = Number(button.dataset.page);
      if (!Number.isInteger(page) || page < 1 || page > totalPages || page === currentPage) return;
      onPageChange(page);
    });
  });
}

function renderAdminDishesPage() {
  const totalPages = Math.max(1, Math.ceil(adminPageDishes.length / DISH_LIST_PAGE_SIZE));
  adminPage = Math.min(Math.max(1, adminPage), totalPages);
  const start = (adminPage - 1) * DISH_LIST_PAGE_SIZE;
  renderCards(
    adminGrid,
    adminPageDishes.slice(start, start + DISH_LIST_PAGE_SIZE),
    "还没有录入菜品。",
    { deleteButton: isAdmin() }
  );
  renderPagination(adminPagination, adminPageDishes.length, adminPage, (page) => {
    adminPage = page;
    renderAdminDishesPage();
    adminGrid.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function getDishCandidates() {
  const candidates = new Map();
  for (const dish of allDishes.filter((item) => item.restaurantKey === weeklyRestaurant)) {
    const normalized = normalizeForDishMatch(dish.name);
    if (!normalized) continue;
    candidates.set(normalized, { name: dish.name, normalized, dish });
  }
  for (const name of menuNameLexicon) {
    const normalized = normalizeForDishMatch(name);
    if (!normalized || candidates.has(normalized)) continue;
    candidates.set(normalized, { name, normalized, dish: findDishForName(name, weeklyRestaurant) });
  }
  return [...candidates.values()].sort((a, b) => b.normalized.length - a.normalized.length);
}

function extractKnownDishMatches(sourceText) {
  const normalizedSource = normalizeForDishMatch(sourceText);
  if (!normalizedSource) return [];
  const occurrences = [];
  for (const candidate of getDishCandidates()) {
    let start = normalizedSource.indexOf(candidate.normalized);
    while (start !== -1) {
      occurrences.push({ ...candidate, start, end: start + candidate.normalized.length });
      start = normalizedSource.indexOf(candidate.normalized, start + 1);
    }
  }
  occurrences.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const accepted = [];
  const seen = new Set();
  for (const item of occurrences) {
    if (seen.has(item.normalized)) continue;
    if (accepted.some((acceptedItem) => item.start < acceptedItem.end && item.end > acceptedItem.start)) continue;
    accepted.push(item);
    seen.add(item.normalized);
  }
  return accepted.sort((a, b) => a.start - b.start);
}

async function recognizeImageFileInBrowser(file) {
  if (!file || typeof window.TextDetector !== "function") {
    return { text: "", data: null, supported: false };
  }
  let bitmap = null;
  try {
    const detector = new window.TextDetector();
    bitmap = await createImageBitmap(file);
    const results = await detector.detect(bitmap);
    const lines = results.map((item) => {
      const box = item.boundingBox || {};
      return {
        text: item.rawValue || "",
        bbox: {
          x0: Number(box.x || box.left || 0),
          y0: Number(box.y || box.top || 0),
          x1: Number(box.x || box.left || 0) + Number(box.width || 0),
          y1: Number(box.y || box.top || 0) + Number(box.height || 0)
        }
      };
    }).filter((item) => item.text);
    const text = lines.map((item) => item.text).join("\n");
    return { text, data: { text, lines, words: lines }, supported: true };
  } catch {
    return { text: "", data: null, supported: true };
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }
}

async function loadAdminDishes(name = "", resetPage = false) {
  adminMessage.textContent = "正在加载菜品...";
  try {
    const restaurantKey = document.querySelector("#adminRestaurantFilter").value;
    const dishes = await fetchDishes(name, "", restaurantKey);
    adminPageDishes = dishes;
    if (resetPage) adminPage = 1;
    document.querySelector("#adminCount").textContent = `${dishes.length} 条记录`;
    renderAdminDishesPage();
    adminMessage.textContent = dishes.length ? "数据已从数据库加载。" : "";
  } catch (error) {
    adminPageDishes = [];
    adminGrid.innerHTML = "";
    adminPagination.innerHTML = "";
    adminPagination.classList.add("hidden");
    document.querySelector("#adminCount").textContent = "0 条记录";
    adminMessage.textContent = friendlyError(error);
  }
}

function normalizeVoteStatus(payload) {
  const row = Array.isArray(payload) ? payload[0] : payload;
  const ids = Array.isArray(row?.voted_dish_ids) ? row.voted_dish_ids : [];
  const dislikedIds = Array.isArray(row?.disliked_dish_ids) ? row.disliked_dish_ids : [];
  return {
    usedVotes: Number(row?.used_votes || 0),
    remainingVotes: Number(row?.remaining_votes ?? DAILY_VOTE_LIMIT),
    votedDishIds: new Set(ids.filter(Boolean)),
    dislikedDishIds: new Set(dislikedIds.filter(Boolean))
  };
}

function updateVoteQuota() {
  voteQuota.textContent = `今日剩余 ${Math.max(0, voteStatus.remainingVotes)} 票`;
}

async function loadVoteStatus() {
  try {
    const payload = await secureActionFetch("get_vote_status", {}, { requireSession: false });
    voteStatus = normalizeVoteStatus(payload);
  } catch {
    voteStatus = {
      usedVotes: 0,
      remainingVotes: DAILY_VOTE_LIMIT,
      votedDishIds: new Set(),
      dislikedDishIds: new Set()
    };
  }
  updateVoteQuota();
  return voteStatus;
}

async function loadVoteDishes(resetPage = false) {
  const runId = ++voteLoadRunId;
  const requestedRestaurant = voteRestaurant;
  voteMessage.textContent = "正在加载菜品...";
  try {
    await loadVoteStatus();
    const dishes = await attachTopComments(
      await attachDishVoteTotals(await fetchDishes("", "", requestedRestaurant))
    );
    if (runId !== voteLoadRunId) return;
    setVoteDishes(dishes, resetPage);
    voteMessage.textContent = dishes.length
      ? `今天已用 ${voteStatus.usedVotes} 票，每天最多 ${DAILY_VOTE_LIMIT} 票。`
      : `${restaurantLabel(requestedRestaurant)}还没有菜品，请先在后台录入。`;
  } catch (error) {
    if (runId !== voteLoadRunId) return;
    votePageDishes = [];
    voteGrid.innerHTML = "";
    votePagination.innerHTML = "";
    votePagination.classList.add("hidden");
    voteMessage.textContent = friendlyError(error);
  }
}

function setVoteDishes(dishes, resetPage = false) {
  votePageDishes = dishes;
  if (resetPage) votePage = 1;
  renderVoteDishesPage();
}

function renderVoteDishesPage() {
  const totalPages = Math.max(1, Math.ceil(votePageDishes.length / DISH_LIST_PAGE_SIZE));
  votePage = Math.min(Math.max(1, votePage), totalPages);
  const start = (votePage - 1) * DISH_LIST_PAGE_SIZE;
  document.querySelector("#voteCount").textContent = `${votePageDishes.length} 个菜品`;
  renderVoteCards(votePageDishes.slice(start, start + DISH_LIST_PAGE_SIZE));
  renderPagination(votePagination, votePageDishes.length, votePage, (page) => {
    votePage = page;
    renderVoteDishesPage();
    voteGrid.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderVoteCards(dishes) {
  voteGrid.innerHTML = dishes.length
    ? dishes.map((dish) => {
      const voted = voteStatus.votedDishIds.has(dish.id);
      const disliked = voteStatus.dislikedDishIds.has(dish.id);
      const alreadyActed = voted || disliked;
      const noQuota = voteStatus.remainingVotes <= 0 && !alreadyActed;
      return `
      <article class="vote-card">
        <div class="vote-media">
          ${renderDishImage(dish)}
          <p class="top-comment">${dish.topComment ? `热门评论：${escapeHtml(dish.topComment.content)} <span>${Number(dish.topComment.likeCount || 0)} 赞</span>` : "暂无评论"}</p>
        </div>
        <div class="vote-body">
          <h3>${escapeHtml(dish.name)}</h3>
          <div class="vote-actions">
            <span class="vote-action-pair">
              <button class="primary vote-button" type="button" data-id="${escapeHtml(dish.id)}" data-vote-type="vote" ${alreadyActed || noQuota ? "disabled" : ""}>${voted ? "今天已投" : "投票"}</button>
              <span class="vote-action-total" aria-label="累计普通票">总：${Number(dish.regularVoteCount || 0)}</span>
            </span>
            <span class="vote-action-pair dislike-action-pair">
              <button class="secondary vote-button dislike-button" type="button" data-id="${escapeHtml(dish.id)}" data-vote-type="dislike" ${alreadyActed || noQuota ? "disabled" : ""}>${disliked ? "已踩" : "踩它"}</button>
              <span class="vote-action-total" aria-label="累计不满意票">总：${Number(dish.dislikeVoteCount || 0)}</span>
            </span>
            <button class="secondary comment-button" type="button" data-id="${escapeHtml(dish.id)}" data-name="${escapeHtml(dish.name)}">评论</button>
          </div>
        </div>
      </article>`;
    }).join("")
    : `<div class="empty-state">还没有菜品，请先在后台录入。</div>`;

  voteGrid.querySelectorAll(".vote-button").forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      const actionRestaurant = voteRestaurant;
      try {
        const voterGroup = await ensureVoterGroup();
        if (!voterGroup) {
          voteMessage.textContent = "完成信息筛查后才能投票。";
          return;
        }
        const row = await voteDish(button.dataset.id, button.dataset.voteType || "vote");
        if (row.alreadyVoted) {
          if (row.voteType === "dislike") voteStatus.dislikedDishIds.add(row.id);
          else voteStatus.votedDishIds.add(row.id);
          voteMessage.textContent = row.voteType === "dislike"
            ? `你今天已经踩过「${row.name}」了。`
            : `你今天已经给「${row.name}」投过票了。`;
        } else if (row.limitReached) {
          voteMessage.textContent = `今天 15 票已经用完，明天再来投。`;
        } else {
          if (row.voteType === "dislike") {
            voteStatus.dislikedDishIds.add(row.id);
            voteMessage.textContent = `已踩「${row.name}」。今天还剩 ${row.remainingVotes} 票。`;
          } else {
            voteStatus.votedDishIds.add(row.id);
            voteMessage.textContent = `已为「${row.name}」投票。今天还剩 ${row.remainingVotes} 票。`;
          }
        }
        voteStatus.usedVotes = row.usedVotes;
        voteStatus.remainingVotes = row.remainingVotes;
        updateVoteQuota();
        const refreshedDishes = await attachTopComments(
          await attachDishVoteTotals(await fetchDishes("", "", actionRestaurant))
        );
        if (voteRestaurant === actionRestaurant) setVoteDishes(refreshedDishes, false);
      } catch (error) {
        voteMessage.textContent = friendlyError(error);
      } finally {
        button.disabled = false;
      }
    });
  });

  voteGrid.querySelectorAll(".comment-button").forEach((button) => {
    button.addEventListener("click", () => openCommentModal(button.dataset.id, button.dataset.name));
  });
}

function setVoteRestaurant(restaurantKey) {
  voteRestaurant = restaurantKey;
  document.querySelectorAll("[data-vote-restaurant]").forEach((button) => {
    button.classList.toggle("active", button.dataset.voteRestaurant === restaurantKey);
  });
  loadVoteDishes(true);
}

async function voteDish(id, voteType = "vote") {
  const rows = await secureActionFetch("rate_dish", {
    dishId: id,
    voterGroup: getVoterGroup() || "anonymous",
    voteType
  });
  const row = Array.isArray(rows) ? rows[0] : rows;
  if (!row) throw new Error("投票失败，请重试。");
  const dish = allDishes.find((item) => item.id === row.id);
  if (dish) dish.voteCount = Number(row.vote_count || row.voteCount || 0);
  return {
    id: row.id,
    name: row.name || dish?.name || "",
    voteCount: Number(row.vote_count || row.voteCount || 0),
    usedVotes: Number(row.used_votes || 0),
    remainingVotes: Number(row.remaining_votes ?? 0),
    alreadyVoted: Boolean(row.already_voted),
    limitReached: Boolean(row.limit_reached),
    voteType: row.recorded_vote_type || voteType
  };
}

async function loadDishComments(dishId) {
  try {
    const rows = await supabaseFetch(`dish_comments?select=${COMMENT_COLUMNS}&dish_id=eq.${encodeURIComponent(dishId)}&order=like_count.desc,created_at.desc&limit=500`);
    renderComments((Array.isArray(rows) ? rows : []).map(normalizeComment));
    commentMessage.textContent = "";
  } catch (error) {
    renderComments([]);
    commentMessage.textContent = friendlyError(error);
  }
}

function renderComments(comments) {
  commentList.innerHTML = comments.length
    ? comments.map((comment) => `
      <article class="comment-row" data-comment-id="${escapeHtml(comment.id)}">
        <p>${escapeHtml(comment.content)}</p>
        <div class="comment-actions">
          <span><strong data-comment-like="${escapeHtml(comment.id)}">${Number(comment.likeCount || 0)}</strong> 赞</span>
          <button class="secondary comment-like" type="button" data-id="${escapeHtml(comment.id)}">点赞</button>
          ${isAdmin() ? `<button class="danger dish-comment-delete" type="button" data-id="${escapeHtml(comment.id)}">删除</button>` : ""}
        </div>
      </article>`).join("")
    : `<div class="empty-state">还没有评论。</div>`;

  commentList.querySelectorAll(".comment-like").forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const rows = await secureActionFetch("like_dish_comment", {
          commentId: button.dataset.id
        });
        const row = Array.isArray(rows) ? rows[0] : rows;
        const total = row ? document.querySelector(`[data-comment-like="${CSS.escape(row.id)}"]`) : null;
        if (total) total.textContent = Number(row.like_count || 0);
        button.classList.add("liked");
        commentMessage.textContent = row?.already_liked ? "已经赞过这条评论。" : "已点赞。";
      } catch (error) {
        commentMessage.textContent = friendlyError(error);
      } finally {
        if (!button.classList.contains("liked")) button.disabled = false;
      }
    });
  });

  commentList.querySelectorAll(".dish-comment-delete").forEach((button) => {
    button.addEventListener("click", async () => {
      if (button.disabled || !window.confirm("确定删除这条菜品评论吗？删除后无法恢复。")) return;
      button.disabled = true;
      const originalText = button.textContent;
      button.textContent = "删除中...";
      try {
        const deleted = await supabaseFetch("rpc/admin_delete_dish_comment", {
          method: "POST",
          body: JSON.stringify({
            p_comment_id: button.dataset.id,
            p_admin_password: getAdminPassword()
          })
        });
        const result = Array.isArray(deleted) ? deleted[0] : deleted;
        if (result === false) throw new Error("没有找到对应的菜品评论");
        await loadDishComments(activeCommentDish?.id || "");
        commentMessage.textContent = "评论已删除。";
      } catch (error) {
        commentMessage.textContent = friendlyError(error);
        button.disabled = false;
        button.textContent = originalText;
      }
    });
  });
}

function openCommentModal(dishId, dishName) {
  activeCommentDish = { id: dishId, name: dishName };
  commentTitle.textContent = `${dishName}的评论`;
  commentInput.value = "";
  commentMessage.textContent = "正在加载评论...";
  commentModal.classList.remove("hidden");
  loadDishComments(dishId);
  commentInput.focus();
}

async function savePendingComment() {
  if (!activeCommentDish) return;
  const content = commentInput.value.trim();
  if (!content) return;
  await secureActionFetch("add_dish_comment", {
    dishId: activeCommentDish.id,
    content: content.slice(0, 500)
  });
  commentInput.value = "";
}

async function closeCommentModal() {
  try {
    await savePendingComment();
  } catch (error) {
    commentMessage.textContent = friendlyError(error);
    return;
  }
  commentModal.classList.add("hidden");
  activeCommentDish = null;
  if (currentView === "vote") loadVoteDishes();
}

function normalizeDiscussionComment(row) {
  return {
    id: row.id,
    parentId: row.parent_id || null,
    content: row.content || "",
    restaurantScope: normalizeDiscussionScope(row.restaurant_scope),
    likeCount: Number(row.like_count || 0),
    visitorKey: row.visitor_key || "",
    createdAt: row.created_at || new Date().toISOString()
  };
}

function normalizeDiscussionScope(value) {
  return ["hotbao", "qilifang", "both"].includes(value) ? value : "both";
}

function discussionTagsHtml(scopeValue) {
  const scope = normalizeDiscussionScope(scopeValue);
  const tags = [];
  if (scope === "hotbao" || scope === "both") {
    tags.push('<span class="discussion-tag">303荷特宝</span>');
  }
  if (scope === "qilifang" || scope === "both") {
    tags.push('<span class="discussion-tag discussion-tag-qilifang">299七立方</span>');
  }
  return `<div class="discussion-tags" aria-label="意见标签">${tags.join("")}</div>`;
}

function discussionScopeOptionsHtml(name) {
  return `
    <fieldset class="discussion-scope-fieldset">
      <legend>选择标签</legend>
      <div class="discussion-scope-options">
        <label><input type="radio" name="${escapeHtml(name)}" value="hotbao" required />303荷特宝</label>
        <label><input type="radio" name="${escapeHtml(name)}" value="qilifang" />299七立方</label>
        <label><input type="radio" name="${escapeHtml(name)}" value="both" />两者皆有</label>
      </div>
    </fieldset>`;
}

function discussionCommentHtml(comment, childrenMap, depth = 0) {
  const children = childrenMap.get(comment.id) || [];
  const dateText = new Date(comment.createdAt).toLocaleString("zh-CN", { hour12: false });
  const adminDeleteButton = isAdmin()
    ? `<button class="ghost discussion-delete" type="button" data-id="${escapeHtml(comment.id)}">删除</button>`
    : "";
  return `
    <article class="discussion-comment${depth ? " discussion-reply" : ""}" data-discussion-id="${escapeHtml(comment.id)}">
      <div class="discussion-content-row">
        <p>${escapeHtml(comment.content)}</p>
        ${discussionTagsHtml(comment.restaurantScope)}
      </div>
      <div class="discussion-meta">
        <time>${escapeHtml(dateText)}</time>
        <div class="discussion-actions">
          <button class="ghost discussion-like" type="button" data-id="${escapeHtml(comment.id)}" aria-label="赞同这条意见">赞同 <strong data-discussion-like-count="${escapeHtml(comment.id)}">${comment.likeCount}</strong></button>
          <button class="ghost discussion-reply-button" type="button" data-id="${escapeHtml(comment.id)}">回复</button>
          ${adminDeleteButton}
        </div>
      </div>
      <form class="discussion-reply-form hidden" data-parent-id="${escapeHtml(comment.id)}">
        <textarea rows="2" maxlength="1000" placeholder="回复这条评论"></textarea>
        ${discussionScopeOptionsHtml("replyScope")}
        <div class="compact-actions"><button class="primary" type="submit">提交回复</button><button class="secondary cancel-reply" type="button">取消</button></div>
      </form>
      ${children.length ? `<div class="discussion-children">${children.map((child) => discussionCommentHtml(child, childrenMap, depth + 1)).join("")}</div>` : ""}
    </article>`;
}

function renderDiscussionComments(comments) {
  const childrenMap = new Map();
  for (const comment of comments) {
    const key = comment.parentId || "root";
    const bucket = childrenMap.get(key) || [];
    bucket.push(comment);
    childrenMap.set(key, bucket);
  }
  const roots = (childrenMap.get("root") || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  document.querySelector("#discussionCount").textContent = `${roots.length} 条帖子`;
  discussionList.innerHTML = roots.length
    ? roots.map((comment) => discussionCommentHtml(comment, childrenMap)).join("")
    : `<div class="empty-state">还没有人发表意见。</div>`;

  discussionList.querySelectorAll(".discussion-like").forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const rows = await secureActionFetch("like_discussion_comment", {
          commentId: button.dataset.id
        });
        const row = Array.isArray(rows) ? rows[0] : rows;
        const target = row ? document.querySelector(`[data-discussion-like-count="${CSS.escape(row.id)}"]`) : null;
        if (target) target.textContent = Number(row.like_count || 0);
        button.classList.remove("like-pop");
        void button.offsetWidth;
        button.classList.add("like-pop");
        button.disabled = true;
        button.classList.add("liked");
        button.setAttribute("aria-label", "今天已经赞同过这条意见");
        discussionMessage.textContent = row?.already_liked
          ? "今天已经赞同过这条意见。"
          : "已赞同这条意见，今天不能重复点赞。";
      } catch (error) {
        discussionMessage.textContent = friendlyError(error);
      } finally {
        if (!button.classList.contains("liked")) button.disabled = false;
      }
    });
  });

  discussionList.querySelectorAll(".discussion-delete").forEach((button) => {
    button.addEventListener("click", () => deleteDiscussionComment(button.dataset.id, button));
  });

  discussionList.querySelectorAll(".discussion-reply-button").forEach((button) => {
    button.addEventListener("click", () => {
      const form = button.closest(".discussion-comment").querySelector(":scope > .discussion-reply-form");
      form.classList.toggle("hidden");
      if (!form.classList.contains("hidden")) form.querySelector("textarea").focus();
    });
  });

  discussionList.querySelectorAll(".cancel-reply").forEach((button) => {
    button.addEventListener("click", () => {
      const form = button.closest("form");
      form.reset();
      form.classList.add("hidden");
    });
  });

  discussionList.querySelectorAll(".discussion-reply-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const content = form.querySelector("textarea").value.trim();
      const restaurantScope = form.querySelector('input[name="replyScope"]:checked')?.value || "";
      if (!content) {
        discussionMessage.textContent = "请输入回复内容。";
        return;
      }
      if (!restaurantScope) {
        discussionMessage.textContent = "请选择303荷特宝、299七立方或两者皆有。";
        return;
      }
      const submit = form.querySelector("button[type='submit']");
      submit.disabled = true;
      try {
        await addDiscussionComment(form.dataset.parentId, content, restaurantScope);
        discussionMessage.textContent = "回复已发布。";
        await loadDiscussion();
      } catch (error) {
        discussionMessage.textContent = friendlyError(error);
      } finally {
        submit.disabled = false;
      }
    });
  });
}

async function deleteDiscussionComment(id, button) {
  if (!isAdmin()) {
    openAdminModal();
    return;
  }
  if (!window.confirm("确认删除这条意见及其所有回复吗？")) return;
  button.disabled = true;
  discussionMessage.textContent = "正在删除意见...";
  try {
    await supabaseFetch("rpc/admin_delete_discussion_comment", {
      method: "POST",
      body: JSON.stringify({ p_comment_id: id, p_admin_password: getAdminPassword() })
    });
    await loadDiscussion();
    discussionMessage.textContent = "意见及其回复已删除。";
  } catch (error) {
    discussionMessage.textContent = friendlyError(error);
    button.disabled = false;
  }
}

async function addDiscussionComment(parentId, content, restaurantScope) {
  return secureActionFetch("add_discussion_comment", {
    parentId: parentId || null,
    content: content.slice(0, 1000),
    restaurantScope: normalizeDiscussionScope(restaurantScope)
  });
}

async function loadDiscussion() {
  discussionMessage.textContent = "正在加载意见...";
  try {
    let rows;
    try {
      rows = await supabaseFetch(`discussion_comments?select=${DISCUSSION_COLUMNS}&order=created_at.asc&limit=2000`);
    } catch (error) {
      if (!/restaurant_scope/i.test(String(error?.message || error || ""))) throw error;
      rows = await supabaseFetch(`discussion_comments?select=${DISCUSSION_LEGACY_COLUMNS}&order=created_at.asc&limit=2000`);
    }
    renderDiscussionComments((Array.isArray(rows) ? rows : []).map(normalizeDiscussionComment));
    discussionMessage.textContent = "";
  } catch (error) {
    discussionList.innerHTML = "";
    discussionMessage.textContent = friendlyError(error);
  }
}

async function loadRankingDishes() {
  const runId = ++rankingLoadRunId;
  rankMessage.textContent = "正在加载菜品好吃榜...";
  try {
    const payload = await supabaseFetch("rpc/get_dish_ranking", {
      method: "POST",
      body: JSON.stringify({ p_vote_type: "vote", p_period: rankingMode })
    });
    if (runId !== rankingLoadRunId) return;
    const data = Array.isArray(payload) ? payload[0] || {} : payload || {};
    await loadAllDishes();
    const rankings = await attachTopComments(
      Array.isArray(data.rankings) ? data.rankings.map(normalizeDish) : []
    );
    if (runId !== rankingLoadRunId) return;
    const hotbaoDishes = rankings.filter((dish) => dish.restaurantKey === "hotbao");
    const qilifangDishes = rankings.filter((dish) => dish.restaurantKey === "qilifang");
    const hotbaoTotalCount = allDishes.filter((dish) => dish.restaurantKey === "hotbao").length;
    const qilifangTotalCount = allDishes.filter((dish) => dish.restaurantKey === "qilifang").length;
    const displayLimit = rankingMode === "biweekly" ? 20 : RANKING_DISPLAY_LIMIT;
    const emptyText = rankingMode === "biweekly" ? "最近两周暂无好吃票数据。" : "还没有好吃票数据。";
    renderRanking(hotbaoRankList, hotbaoDishes, "hotbaoRankCount", emptyText, hotbaoTotalCount, displayLimit);
    renderRanking(qilifangRankList, qilifangDishes, "qilifangRankCount", emptyText, qilifangTotalCount, displayLimit);
    updateRankingVoteStats([], [], {
      totalVotes: data.total_votes,
      hotbaoVotes: data.hotbao_votes,
      qilifangVotes: data.qilifang_votes
    });
    if (rankingMode === "biweekly") updateRankingPeriod(data.start_date, data.end_date);
    rankMessage.textContent = "";
  } catch (error) {
    if (runId !== rankingLoadRunId) return;
    hotbaoRankList.innerHTML = "";
    qilifangRankList.innerHTML = "";
    updateRankingVoteStats([], []);
    updateRankingPeriod();
    rankMessage.textContent = friendlyError(error);
  }
}

async function loadDislikeRankingDishes() {
  const runId = ++dislikeRankingLoadRunId;
  dislikeRankMessage.textContent = "正在加载菜品踩榜...";
  try {
    const payload = await supabaseFetch("rpc/get_dish_ranking", {
      method: "POST",
      body: JSON.stringify({ p_vote_type: "dislike", p_period: dislikeRankingMode })
    });
    if (runId !== dislikeRankingLoadRunId) return;
    const data = Array.isArray(payload) ? payload[0] || {} : payload || {};
    await loadAllDishes();
    const rankings = await attachTopComments(
      Array.isArray(data.rankings) ? data.rankings.map(normalizeDish) : []
    );
    if (runId !== dislikeRankingLoadRunId) return;
    const hotbaoDishes = rankings.filter((dish) => dish.restaurantKey === "hotbao");
    const qilifangDishes = rankings.filter((dish) => dish.restaurantKey === "qilifang");
    const hotbaoTotalCount = allDishes.filter((dish) => dish.restaurantKey === "hotbao").length;
    const qilifangTotalCount = allDishes.filter((dish) => dish.restaurantKey === "qilifang").length;
    const displayLimit = dislikeRankingMode === "biweekly" ? 20 : RANKING_DISPLAY_LIMIT;
    const emptyText = dislikeRankingMode === "biweekly" ? "最近两周暂无不满意票数据。" : "还没有不满意票数据。";
    renderRanking(
      hotbaoDislikeRankList,
      hotbaoDishes,
      "hotbaoDislikeRankCount",
      emptyText,
      hotbaoTotalCount,
      displayLimit,
      "dislike"
    );
    renderRanking(
      qilifangDislikeRankList,
      qilifangDishes,
      "qilifangDislikeRankCount",
      emptyText,
      qilifangTotalCount,
      displayLimit,
      "dislike"
    );
    updateDislikeRankingVoteStats({
      totalVotes: data.total_votes,
      hotbaoVotes: data.hotbao_votes,
      qilifangVotes: data.qilifang_votes
    });
    if (dislikeRankingMode === "biweekly") {
      updateRankingPeriod(data.start_date, data.end_date, "dislikeRankingPeriod");
    }
    dislikeRankMessage.textContent = "";
  } catch (error) {
    if (runId !== dislikeRankingLoadRunId) return;
    hotbaoDislikeRankList.innerHTML = "";
    qilifangDislikeRankList.innerHTML = "";
    updateDislikeRankingVoteStats();
    updateRankingPeriod("", "", "dislikeRankingPeriod");
    dislikeRankMessage.textContent = friendlyError(error);
  }
}

function getShanghaiDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

function fallbackBiweeklyPeriod() {
  const current = getShanghaiDateParts();
  const end = new Date(Date.UTC(current.year, current.month - 1, current.day));
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 13);
  const toIsoDate = (date) => [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0")
  ].join("-");
  return { startDate: toIsoDate(start), endDate: toIsoDate(end) };
}

function formatShortDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  return match ? `${Number(match[2])}月${Number(match[3])}日` : "";
}

function updateRankingPeriod(startDate = "", endDate = "", targetId = "rankingPeriod") {
  const fallback = fallbackBiweeklyPeriod();
  const start = startDate || fallback.startDate;
  const end = endDate || fallback.endDate;
  document.querySelector(`#${targetId}`).textContent = `双周周期：${formatShortDate(start)} - ${formatShortDate(end)}`;
}

function setRankingMode(mode) {
  if (!["biweekly", "total"].includes(mode) || mode === rankingMode) return;
  rankingMode = mode;
  document.querySelector("#rankingPeriod").classList.toggle("hidden", mode === "total");
  document.querySelectorAll("[data-ranking-mode]").forEach((button) => {
    const active = button.dataset.rankingMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  loadRankingDishes();
}

function setDislikeRankingMode(mode) {
  if (!["biweekly", "total"].includes(mode) || mode === dislikeRankingMode) return;
  dislikeRankingMode = mode;
  document.querySelector("#dislikeRankingPeriod").classList.toggle("hidden", mode === "total");
  document.querySelectorAll("[data-dislike-ranking-mode]").forEach((button) => {
    const active = button.dataset.dislikeRankingMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  loadDislikeRankingDishes();
}

function updateRankingVoteStats(hotbaoDishes, qilifangDishes, summary = null) {
  const sumVotes = (dishes) => dishes.reduce((total, dish) => total + Number(dish.voteCount || 0), 0);
  const hotbaoVotes = summary ? Number(summary.hotbaoVotes || 0) : sumVotes(hotbaoDishes);
  const qilifangVotes = summary ? Number(summary.qilifangVotes || 0) : sumVotes(qilifangDishes);
  const totalVotes = summary ? Number(summary.totalVotes || 0) : hotbaoVotes + qilifangVotes;
  document.querySelector("#totalRankVotes").textContent = formatCount(totalVotes);
  document.querySelector("#hotbaoRankVotes").textContent = formatCount(hotbaoVotes);
  document.querySelector("#qilifangRankVotes").textContent = formatCount(qilifangVotes);
}

function updateDislikeRankingVoteStats(summary = null) {
  document.querySelector("#totalDislikeRankVotes").textContent = formatCount(summary?.totalVotes || 0);
  document.querySelector("#hotbaoDislikeRankVotes").textContent = formatCount(summary?.hotbaoVotes || 0);
  document.querySelector("#qilifangDislikeRankVotes").textContent = formatCount(summary?.qilifangVotes || 0);
}

function renderRanking(
  target,
  dishes,
  countId,
  emptyText = "还没有菜品，请先在后台录入。",
  totalCount = dishes.length,
  displayLimit = RANKING_DISPLAY_LIMIT,
  rankingType = "favorite"
) {
  const visibleDishes = dishes.slice(0, displayLimit);
  document.querySelector(`#${countId}`).textContent = `${totalCount} 个菜品`;
  target.innerHTML = visibleDishes.length
    ? visibleDishes.map((dish, index) => {
      const rank = index + 1;
      const isHot = rank <= 5;
      const topComment = dish.topComment
        ? `热门评论：${escapeHtml(dish.topComment.content)} · ${Number(dish.topComment.likeCount || 0)}赞`
        : "暂无评论";
      return `
        <article class="rank-row ${isHot ? "rank-hot" : ""} ${rankingType === "dislike" ? "rank-dislike" : ""}">
          <div class="rank-number">#${rank}</div>
          ${dish.imageUrl ? `<img src="${escapeHtml(dish.imageUrl)}" alt="${escapeHtml(dish.name)}" />` : `<div class="image-fallback rank-fallback">暂无图片</div>`}
          <div class="rank-main">
            <div class="rank-title">
              <h3>${escapeHtml(dish.name)}</h3>
              ${isHot ? `<span class="hot-badge">HOT</span><span class="hot-badge hot-cn">${rankingType === "dislike" ? "热议" : "热菜"}</span>` : ""}
            </div>
            <p class="rank-comment">${topComment}</p>
          </div>
          <div class="rank-votes">${Number(dish.voteCount || 0)}</div>
        </article>`;
    }).join("")
    : `<div class="empty-state">${escapeHtml(emptyText)}</div>`;
}

function ensureWeeklySlots(dayId, mealId) {
  weeklyMenus[weeklyRestaurant] = weeklyMenus[weeklyRestaurant] || createEmptyWeeklyMenu();
  const menu = weeklyMenus[weeklyRestaurant];
  menu[dayId] = menu[dayId] || {};
  const values = Array.isArray(menu[dayId][mealId]) ? menu[dayId][mealId] : [];
  menu[dayId][mealId] = Array.from({ length: WEEKLY_COLUMNS }, (_, index) => values[index] || "");
  return menu[dayId][mealId];
}

function createWeeklyForm() {
  renderWeeklyTable();
}

function setWeeklyMeal(mealId) {
  weeklyActiveMeal = mealId;
  document.querySelectorAll(".meal-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.weeklyMeal === mealId);
  });
  renderWeeklyTable();
}

function setWeeklyRestaurant(restaurantKey) {
  weeklyRestaurant = restaurantKey;
  document.querySelectorAll("[data-weekly-restaurant]").forEach((button) => {
    button.classList.toggle("active", button.dataset.weeklyRestaurant === restaurantKey);
  });
  renderWeeklyTable();
  weeklyMessage.textContent = `当前显示${restaurantLabel(restaurantKey)}的一周菜单。`;
}

function renderWeeklyTable() {
  const meal = meals.find((item) => item.id === weeklyActiveMeal) || meals[0];
  document.querySelector("#weeklyMealLabel").textContent = `当前编辑：${restaurantLabel(weeklyRestaurant)} · ${meal.label}`;
  weeklyTable.innerHTML = `
    <thead>
      <tr>
        <th>星期</th>
        ${Array.from({ length: WEEKLY_COLUMNS }, (_, index) => `<th>菜品${index + 1}</th>`).join("")}
      </tr>
    </thead>
    <tbody>
      ${days.map((day) => {
        const values = ensureWeeklySlots(day.id, meal.id);
        return `
          <tr>
            <th>${day.label}</th>
            ${values.map((value, index) => `
              <td>
                <input class="weekly-cell" data-day="${day.id}" data-meal="${meal.id}" data-index="${index}" value="${escapeHtml(value)}" placeholder="菜名" autocomplete="off" />
              </td>`).join("")}
          </tr>`;
      }).join("")}
    </tbody>`;

  weeklyTable.querySelectorAll(".weekly-cell").forEach((input) => {
    input.addEventListener("input", () => {
      ensureWeeklySlots(input.dataset.day, input.dataset.meal)[Number(input.dataset.index)] = input.value;
    });
    input.addEventListener("paste", (event) => handleWeeklyPaste(event, input));
  });
}

function handleWeeklyPaste(event, input) {
  const pasted = event.clipboardData?.getData("text") || "";
  if (!pasted.includes("\t") && !pasted.includes("\n")) return;
  event.preventDefault();
  const rows = pasted.trim().split(/\r?\n/).map((row) => row.split("\t"));
  const startDayIndex = days.findIndex((day) => day.id === input.dataset.day);
  const startColumn = Number(input.dataset.index);
  rows.forEach((row, rowOffset) => {
    const day = days[startDayIndex + rowOffset];
    if (!day) return;
    row.forEach((value, columnOffset) => {
      const column = startColumn + columnOffset;
      if (column >= WEEKLY_COLUMNS) return;
      ensureWeeklySlots(day.id, weeklyActiveMeal)[column] = value.trim();
    });
  });
  renderWeeklyTable();
}

function normalizeWeeklyMenu(input) {
  const result = createEmptyWeeklyMenu();
  for (const day of days) {
    for (const meal of meals) {
      const value = input?.[day.id]?.[meal.id];
      const items = Array.isArray(value) ? value : (value ? [value] : []);
      result[day.id][meal.id] = Array.from({ length: WEEKLY_COLUMNS }, (_, index) => String(items[index] || "").trim());
    }
  }
  return result;
}

function detectWeeklyDay(value) {
  const text = String(value || "");
  if (/(?:星期|周)\s*一/.test(text) || /\b(?:Mon|Monday)\b/i.test(text)) return "monday";
  if (/(?:星期|周)\s*二/.test(text) || /\b(?:Tue|Tuesday)\b/i.test(text)) return "tuesday";
  if (/(?:星期|周)\s*三/.test(text) || /\b(?:Wed|Wednesday)\b/i.test(text)) return "wednesday";
  if (/(?:星期|周)\s*四/.test(text) || /\b(?:Thu|Thursday)\b/i.test(text)) return "thursday";
  if (/(?:星期|周)\s*五/.test(text) || /\b(?:Fri|Friday)\b/i.test(text)) return "friday";
  return "";
}

function detectWeeklyMeal(value) {
  const text = String(value || "");
  if (/早餐|早饭|早\s*餐|\bbreakfast\b/i.test(text)) return "breakfast";
  if (/午餐|午饭|中餐|\blunch\b/i.test(text)) return "lunch";
  if (/晚餐|晚饭|\bdinner\b/i.test(text)) return "dinner";
  return "";
}

const weeklyImportNonDishWords = new Set([
  ...nonDishWords,
  "备注", "说明", "注意", "每日", "每天", "可能", "调整", "新鲜", "食材", "类别", "分类",
  "主菜", "小菜", "时蔬", "蔬菜", "饮品", "点心", "米饭", "汤品", "水果饮料", "notes"
]);

function cleanWeeklyDishName(value) {
  return String(value || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[A-Za-z][A-Za-z\s&'/-]*$/g, "")
    .replace(/[0-9０-９]+/g, "")
    .replace(/^(?:早餐|午餐|晚餐|早饭|午饭|晚饭|主食|汤品|菜品|类别|分类)\s*[:：-]?/u, "")
    .replace(/^[\s:：,，、/／|]+|[\s:：,，、/／|]+$/g, "")
    .replace(/[()（）【】[\]{}<>《》]/g, "")
    .replace(/\s+/g, "")
    .trim();
}

function isWeeklyDishName(value) {
  const name = cleanWeeklyDishName(value);
  if (name.length < 2 || name.length > 24) return false;
  if (!/[\u3400-\u9fff]/.test(name)) return false;
  if (weeklyImportNonDishWords.has(name)) return false;
  if (/^(?:星期|周)[一二三四五六日天]/u.test(name)) return false;
  if (/^(?:备注|说明|注意|每日|每天|可能|调整|食材新鲜)/u.test(name)) return false;
  return true;
}

function extractWeeklyDishNames(value) {
  const raw = String(value || "").replace(/\r/g, "").trim();
  if (!raw) return [];
  const lines = raw.split("\n").map((line) => line.trim()).filter(Boolean);
  const names = [];

  for (const line of lines) {
    if (/^(?:备注|说明|注意|notes?)\b/i.test(line)) continue;
    const known = extractKnownDishMatches(line).map((item) => item.name).filter(isWeeklyDishName);
    if (known.length) {
      names.push(...known);
      continue;
    }
    const chineseLine = line.replace(/[A-Za-z][\s\S]*$/g, "");
    const pieces = chineseLine.split(/[\/／、，,;；|]+/g);
    for (const piece of pieces) {
      const name = cleanWeeklyDishName(piece);
      if (isWeeklyDishName(name)) names.push(name);
    }
  }

  const seen = new Set();
  return names.filter((name) => {
    const key = normalizeForDishMatch(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function createWeeklyImportResult(sourceType, fileName) {
  return {
    sourceType,
    fileName,
    menu: createEmptyWeeklyMenu(),
    coveredSlots: [],
    coveredSlotKeys: new Set(),
    warnings: []
  };
}

function addWeeklyImportSlot(result, dayId, mealId, names, markEmpty = false) {
  if (!days.some((day) => day.id === dayId) || !meals.some((meal) => meal.id === mealId)) return;
  const key = `${dayId}:${mealId}`;
  const cleaned = names.filter(isWeeklyDishName).slice(0, WEEKLY_COLUMNS);
  result.menu[dayId][mealId] = [...cleaned, ...Array(WEEKLY_COLUMNS - cleaned.length).fill("")];
  if (markEmpty || cleaned.length) {
    if (!result.coveredSlotKeys.has(key)) {
      result.coveredSlotKeys.add(key);
      result.coveredSlots.push({ dayId, mealId });
    }
  }
}

function countWeeklyImportDishes(result) {
  return result.coveredSlots.reduce(
    (total, slot) => total + result.menu[slot.dayId][slot.mealId].filter(Boolean).length,
    0
  );
}

function detectWeeklyDayColumns(rows) {
  const columns = new Map();
  let headerRow = Number.MAX_SAFE_INTEGER;
  rows.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => {
      const dayId = detectWeeklyDay(value);
      if (!dayId || columns.has(dayId)) return;
      columns.set(dayId, { columnIndex, rowIndex });
      headerRow = Math.min(headerRow, rowIndex);
    });
  });
  return { columns, headerRow: headerRow === Number.MAX_SAFE_INTEGER ? -1 : headerRow };
}

function parseWeeklyWorksheet(sheetName, rows, result) {
  const dayInfo = detectWeeklyDayColumns(rows);
  if (!dayInfo.columns.size) return false;

  const sheetMeal = detectWeeklyMeal(sheetName);
  const rowMeals = new Set();
  rows.forEach((row) => {
    const rowMeal = detectWeeklyMeal(row.slice(0, 3).join(" "));
    if (rowMeal) rowMeals.add(rowMeal);
  });
  const fixedMeal = sheetMeal || (rowMeals.size === 1 ? [...rowMeals][0] : "");
  let activeMeal = fixedMeal || "";
  const buckets = Object.fromEntries(meals.map((meal) => [meal.id, Object.fromEntries(days.map((day) => [day.id, []]))]));
  const startRow = Math.max(0, dayInfo.headerRow + 1);

  for (let rowIndex = startRow; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex] || [];
    const rowMeal = detectWeeklyMeal(row.slice(0, 3).join(" "));
    if (!fixedMeal && rowMeal) activeMeal = rowMeal;
    const mealId = fixedMeal || activeMeal;
    if (!mealId) continue;

    for (const day of days) {
      const dayColumn = dayInfo.columns.get(day.id);
      if (!dayColumn) continue;
      const names = extractWeeklyDishNames(row[dayColumn.columnIndex]);
      if (names.length) buckets[mealId][day.id].push(...names);
    }
  }

  const mealsToWrite = fixedMeal ? [fixedMeal] : [...rowMeals];
  if (!mealsToWrite.length) mealsToWrite.push(weeklyActiveMeal);
  for (const mealId of mealsToWrite) {
    for (const day of days) {
      const names = buckets[mealId][day.id] || [];
      addWeeklyImportSlot(result, day.id, mealId, names, true);
    }
  }
  return true;
}

function parseWeeklyWorkbook(workbook, fileName) {
  const result = createWeeklyImportResult("excel", fileName);
  for (const sheetName of workbook.SheetNames || []) {
    const sheet = workbook.Sheets[sheetName];
    const rows = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
    parseWeeklyWorksheet(sheetName, rows, result);
  }
  if (!result.coveredSlots.length) {
    result.warnings.push("没有找到星期列，请确认表格中包含星期一至星期五或 Mon 至 Fri 的表头。");
  }
  return result;
}

function getOcrBoxCenter(box) {
  const bbox = box?.bbox || {};
  return {
    x: (Number(bbox.x0 || 0) + Number(bbox.x1 || 0)) / 2,
    y: (Number(bbox.y0 || 0) + Number(bbox.y1 || 0)) / 2,
    width: Math.max(0, Number(bbox.x1 || 0) - Number(bbox.x0 || 0)),
    height: Math.max(0, Number(bbox.y1 || 0) - Number(bbox.y0 || 0))
  };
}

function parseWeeklyOcrFallback(text, result) {
  const lines = String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let currentDay = "";
  let currentMeal = "";
  for (const line of lines) {
    const dayId = detectWeeklyDay(line);
    const mealId = detectWeeklyMeal(line);
    if (dayId) {
      currentDay = dayId;
      if (mealId) currentMeal = mealId;
      continue;
    }
    if (mealId) {
      currentMeal = mealId;
      continue;
    }
    if (!currentMeal) currentMeal = weeklyActiveMeal;
    if (!currentDay) continue;
    const names = extractWeeklyDishNames(line);
    if (!names.length) continue;
    const existing = result.menu[currentDay][currentMeal].filter(Boolean);
    addWeeklyImportSlot(result, currentDay, currentMeal, [...existing, ...names], true);
  }
}

function parseWeeklyOcrData(data, fileName) {
  const result = createWeeklyImportResult("image", fileName);
  const lines = Array.isArray(data?.lines) ? data.lines.filter((line) => String(line.text || "").trim()) : [];
  const words = Array.isArray(data?.words) ? data.words.filter((word) => String(word.text || "").trim()) : [];
  const dayAnchors = [];
  const mealAnchors = [];

  for (const box of words.length ? words : lines) {
    const text = String(box.text || "");
    const position = getOcrBoxCenter(box);
    const dayId = detectWeeklyDay(text);
    const mealId = detectWeeklyMeal(text);
    if (dayId && !dayAnchors.some((anchor) => anchor.dayId === dayId)) dayAnchors.push({ dayId, ...position });
    if (mealId && !mealAnchors.some((anchor) => anchor.mealId === mealId)) mealAnchors.push({ mealId, ...position });
  }

  if (!dayAnchors.length) {
    parseWeeklyOcrFallback(data?.text || lines.map((line) => line.text).join("\n"), result);
    if (!result.coveredSlots.length) result.warnings.push("图片中没有识别到星期位置，请换一张清晰的餐表图片。");
    return result;
  }

  dayAnchors.sort((a, b) => a.x - b.x);
  mealAnchors.sort((a, b) => a.y - b.y);
  const gaps = dayAnchors.slice(1).map((anchor, index) => anchor.x - dayAnchors[index].x).filter((gap) => gap > 0);
  const columnGap = gaps.length ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length : 180;
  const firstDayX = dayAnchors[0].x;

  const ocrLines = lines.length ? lines : words;
  for (const line of ocrLines) {
    const text = String(line.text || "").trim();
    if (!text || detectWeeklyDay(text) || detectWeeklyMeal(text)) continue;
    const position = getOcrBoxCenter(line);
    if (position.x < firstDayX - columnGap * 0.45) continue;
    const names = extractWeeklyDishNames(text);
    if (!names.length) continue;

    const mealAnchor = [...mealAnchors].reverse().find((anchor) => anchor.y <= position.y + position.height) || null;
    const mealId = mealAnchor?.mealId || weeklyActiveMeal;
    const matchingDays = dayAnchors.filter((anchor) => anchor.x >= position.x - position.width / 2 && anchor.x <= position.x + position.width / 2);
    if (names.length > 1 && position.width > columnGap * 1.35 && matchingDays.length >= names.length) {
      names.forEach((name, index) => {
        const dayId = matchingDays[index].dayId;
        const existing = result.menu[dayId][mealId].filter(Boolean);
        addWeeklyImportSlot(result, dayId, mealId, [...existing, name], true);
      });
      continue;
    }

    const day = dayAnchors.reduce((nearest, anchor) =>
      Math.abs(anchor.x - position.x) < Math.abs(nearest.x - position.x) ? anchor : nearest
    );
    const existing = result.menu[day.dayId][mealId].filter(Boolean);
    addWeeklyImportSlot(result, day.dayId, mealId, [...existing, ...names], true);
  }

  if (!result.coveredSlots.length) {
    parseWeeklyOcrFallback(data?.text || lines.map((line) => line.text).join("\n"), result);
  }
  if (!result.coveredSlots.length) result.warnings.push("没有识别到菜品内容，请换一张清晰度更高的图片。");
  return result;
}

function updateWeeklyImportProgress(message) {
  weeklyImportMessage.textContent = message;
}

function withTimeout(promise, timeoutMs, errorCode) {
  let timer = null;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(errorCode)), timeoutMs);
    })
  ]).finally(() => clearTimeout(timer));
}

function renderWeeklyImportPreview(result) {
  if (!result) {
    weeklyImportPreview.innerHTML = `<div class="empty-state">请选择一个 Excel 文件或菜单图片。</div>`;
    weeklyImportApply.disabled = true;
    return;
  }
  const dishCount = countWeeklyImportDishes(result);
  const warning = result.warnings.length ? `<div class="import-warning">${result.warnings.map(escapeHtml).join("<br />")}</div>` : "";
  const rows = days.flatMap((day) => meals.map((meal) => {
    const key = `${day.id}:${meal.id}`;
    const names = result.menu[day.id][meal.id].filter(Boolean);
    const content = names.length
      ? names.map((name) => `<span class="import-dish-tag">${escapeHtml(name)}</span>`).join("")
      : `<span class="import-empty">空白</span>`;
    return `<tr><th>${day.label}</th><th>${meal.label}</th><td>${content}</td><td>${result.coveredSlotKeys.has(key) ? "已识别" : "未识别"}</td></tr>`;
  })).join("");
  weeklyImportPreview.innerHTML = `
    <div class="import-summary"><strong>${escapeHtml(result.fileName)}</strong><span>将导入${restaurantLabel(weeklyRestaurant)} · 识别 ${dishCount} 个菜品，覆盖 ${result.coveredSlots.length} 个餐次</span></div>
    ${warning}
    <div class="weekly-import-table-wrap">
      <table class="weekly-import-table">
        <thead><tr><th>星期</th><th>餐次</th><th>识别出的菜品</th><th>状态</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  weeklyImportApply.disabled = !result.coveredSlots.length;
}

async function recognizeWeeklyImportFile(file) {
  if (!file) return;
  const runId = ++weeklyImportRunId;
  weeklyImportResult = null;
  weeklyImportApply.disabled = true;
  renderWeeklyImportPreview(null);
  if (file.size > WEEKLY_IMPORT_MAX_BYTES) {
    updateWeeklyImportProgress("文件不能超过 20MB。");
    return;
  }

  weeklyImportBusy = true;
  weeklyImportFile.disabled = true;
  updateWeeklyImportProgress("正在读取文件...");
  try {
    try { await loadAllDishes(); } catch {}
    const isExcel = /\.(xlsx|xls)$/i.test(file.name) || /spreadsheet|excel/.test(file.type);
    if (isExcel) {
      if (!window.XLSX) throw new Error("Excel 解析组件加载失败，请检查网络后刷新页面。");
      updateWeeklyImportProgress("正在分析 Excel 工作表、日期和餐次...");
      const workbook = window.XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      weeklyImportResult = parseWeeklyWorkbook(workbook, file.name);
    } else {
      updateWeeklyImportProgress("正在检查浏览器文字识别能力...");
      const nativeOcr = await recognizeImageFileInBrowser(file);
      if (runId !== weeklyImportRunId) return;
      if (nativeOcr.text) {
        weeklyImportResult = parseWeeklyOcrData(nativeOcr.data, file.name);
      } else {
        if (!window.Tesseract?.recognize) throw new Error("图片 OCR 组件加载失败，请检查网络后刷新页面。");
        const modelPath = new URL("tessdata", document.baseURI).href.replace(/\/$/, "");
        updateWeeklyImportProgress("正在加载网站内置中文模型并识别图片...");
        const ocr = await withTimeout(
          window.Tesseract.recognize(file, "chi_sim", {
            langPath: modelPath,
            gzip: true,
            logger: (info) => {
              if (runId !== weeklyImportRunId) return;
              if (info?.status && typeof info.progress === "number") {
                updateWeeklyImportProgress(`${info.status} ${Math.round(info.progress * 100)}%`);
              }
            }
          }),
          WEEKLY_OCR_TIMEOUT_MS,
          "OCR_TIMEOUT"
        );
        if (runId !== weeklyImportRunId) return;
        weeklyImportResult = parseWeeklyOcrData(ocr.data, file.name);
      }
    }
    if (runId !== weeklyImportRunId) return;
    renderWeeklyImportPreview(weeklyImportResult);
    updateWeeklyImportProgress(weeklyImportResult.coveredSlots.length ? "识别完成，请检查预览后填入。" : "识别完成，但没有可填入的内容。");
  } catch (error) {
    if (runId !== weeklyImportRunId) return;
    weeklyImportResult = null;
    renderWeeklyImportPreview(null);
    updateWeeklyImportProgress(friendlyError(error));
  } finally {
    if (runId !== weeklyImportRunId) return;
    weeklyImportBusy = false;
    weeklyImportFile.disabled = false;
  }
}

function applyWeeklyImport() {
  if (!weeklyImportResult?.coveredSlots.length) return;
  const nextMenu = normalizeWeeklyMenu(weeklyMenus[weeklyRestaurant]);
  for (const slot of weeklyImportResult.coveredSlots) {
    nextMenu[slot.dayId][slot.mealId] = [...weeklyImportResult.menu[slot.dayId][slot.mealId]];
  }
  weeklyMenus[weeklyRestaurant] = nextMenu;
  renderWeeklyTable();
  weeklyImportModal.classList.add("hidden");
  weeklyMessage.textContent = `识别结果已填入${restaurantLabel(weeklyRestaurant)}菜单，请检查后点击“保存一周菜单”。`;
}

function closeWeeklyImportModal() {
  weeklyImportRunId += 1;
  weeklyImportBusy = false;
  weeklyImportFile.disabled = false;
  weeklyImportModal.classList.add("hidden");
  weeklyImportFile.value = "";
  weeklyImportResult = null;
  weeklyImportMessage.textContent = "";
  renderWeeklyImportPreview(null);
}

async function loadWeeklyMenu() {
  weeklyMessage.textContent = "正在加载一周菜单...";
  try {
    const rows = await supabaseFetch("weekly_menu_items?select=id,restaurant_key,weekday,meal_type,dish_id,dish_name,sort_order&order=restaurant_key.asc,weekday.asc,meal_type.asc,sort_order.asc&limit=2000");
    const loaded = createEmptyWeeklyMenus();
    for (const restaurant of restaurants) {
      for (const day of days) {
        for (const meal of meals) loaded[restaurant.id][day.id][meal.id] = [];
      }
    }
    for (const row of Array.isArray(rows) ? rows : []) {
      const restaurantKey = restaurants.some((item) => item.id === row.restaurant_key) ? row.restaurant_key : "hotbao";
      const day = days.find((item) => item.value === Number(row.weekday));
      const meal = meals.find((item) => item.id === row.meal_type);
      if (day && meal && row.dish_name) loaded[restaurantKey][day.id][meal.id][Number(row.sort_order || 0)] = row.dish_name;
    }
    weeklyMenus = Object.fromEntries(restaurants.map((restaurant) => [
      restaurant.id,
      normalizeWeeklyMenu(loaded[restaurant.id])
    ]));
    createWeeklyForm();
    weeklyMessage.textContent = `已加载${restaurantLabel(weeklyRestaurant)}的一周菜单。`;
  } catch (error) {
    weeklyMenus = createEmptyWeeklyMenus();
    createWeeklyForm();
    weeklyMessage.textContent = friendlyError(error);
  }
}

async function saveWeeklyMenu() {
  const submitButton = document.querySelector("#weeklyMenuForm button[type='submit']");
  submitButton.disabled = true;
  weeklyMessage.textContent = "正在保存...";
  try {
    await loadAllDishes();
    const normalized = normalizeWeeklyMenu(weeklyMenus[weeklyRestaurant]);
    const rows = [];
    for (const day of days) {
      for (const meal of meals) {
        normalized[day.id][meal.id]
          .map((name) => String(name || "").trim())
          .filter(Boolean)
          .forEach((name, index) => {
            const matchedDish = findDishForName(name, weeklyRestaurant);
            rows.push({
              restaurant_key: weeklyRestaurant,
              weekday: day.value,
              meal_type: meal.id,
              dish_id: matchedDish?.id || null,
              dish_name: name.slice(0, 120),
              sort_order: index
            });
          });
      }
    }
    await supabaseFetch(`weekly_menu_items?restaurant_key=eq.${encodeURIComponent(weeklyRestaurant)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" }
    });
    if (rows.length) {
      await supabaseFetch("weekly_menu_items", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(rows)
      });
    }
    weeklyMenus[weeklyRestaurant] = normalized;
    renderWeeklyTable();
    weeklyMessage.textContent = `${restaurantLabel(weeklyRestaurant)}的一周菜单已保存到 Supabase。`;
  } catch (error) {
    weeklyMessage.textContent = friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
}

async function removeAllWeeklyMenuItems(restaurantKey = "") {
  const query = restaurantKey
    ? `weekly_menu_items?restaurant_key=eq.${encodeURIComponent(restaurantKey)}`
    : "weekly_menu_items?weekday=gte.1";
  await supabaseFetch(query, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" }
  });
}

async function clearWeeklyMenu() {
  if (!isAdmin()) {
    openAdminModal();
    return;
  }
  const button = document.querySelector("#clearWeeklyMenu");
  if (!window.confirm(`确认清空${restaurantLabel(weeklyRestaurant)}的一周菜单吗？这不会影响另一家食堂，也不会删除菜品库。`)) return;
  button.disabled = true;
  weeklyMessage.textContent = "正在清空一周菜单...";
  try {
    await removeAllWeeklyMenuItems(weeklyRestaurant);
    weeklyMenus[weeklyRestaurant] = createEmptyWeeklyMenu();
    renderWeeklyTable();
    weeklyMessage.textContent = `${restaurantLabel(weeklyRestaurant)}的一周菜单已清空。`;
  } catch (error) {
    weeklyMessage.textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
}

function extensionForType(mimeType) {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImageFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });
}

async function compressImageFile(file) {
  const rawDataUrl = await readFileAsDataUrl(file);
  const image = await loadImageFromDataUrl(rawDataUrl);
  const maxSize = 1600;
  const ratio = Math.min(1, maxSize / image.width, maxSize / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * ratio));
  canvas.height = Math.max(1, Math.round(image.height * ratio));
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
  return {
    blob: blob || file,
    previewUrl: canvas.toDataURL("image/jpeg", 0.84),
    mimeType: "image/jpeg"
  };
}

async function saveDishRecord(name, blob, mimeType, restaurantKey, options = {}) {
  const formData = new FormData();
  formData.append("action", "create");
  formData.append("name", name.slice(0, 120));
  formData.append("restaurantKey", restaurantKey);
  formData.append("visitorKey", getVisitorKey());
  formData.append("submissionPassword", String(options.submissionPassword || ""));
  formData.append("adminPassword", options.admin ? getAdminPassword() : "");
  formData.append("isAdmin", options.admin ? "true" : "false");
  if (options.admin) {
    formData.append("adminSessionToken", sessionStorage.getItem(DISH_ADMIN_SESSION_KEY) || "");
  } else {
    formData.append("turnstileToken", await requestTurnstileToken("dish_write"));
  }
  formData.append("file", blob, `dish.${extensionForType(mimeType)}`);
  const payload = await dishImageFunctionFetch({ method: "POST", body: formData });
  const rows = Array.isArray(payload?.rows) ? payload.rows : [];
  return rows.map(normalizeDish);
}

async function createDish(event) {
  event.preventDefault();
  const submitButton = document.querySelector("#dishForm button[type='submit']");
  const name = document.querySelector("#dishName").value.trim().slice(0, 120);
  const restaurantKey = document.querySelector("#dishRestaurant").value;
  const submissionPassword = document.querySelector("#dishSubmissionPassword").value;
  if (!name || !selectedDishBlob) {
    adminMessage.textContent = "请填写菜名并选择图片。";
    return;
  }
  if (!isAdmin() && !submissionPassword) {
    adminMessage.textContent = "请输入菜品录入口令。";
    return;
  }
  submitButton.disabled = true;
  adminMessage.textContent = "正在上传图片...";
  try {
    const created = await saveDishRecord(name, selectedDishBlob, selectedDishMimeType, restaurantKey, {
      admin: isAdmin(),
      submissionPassword
    });
    allDishes = [...created, ...allDishes];
    dishCacheTime = Date.now();
    adminMessage.textContent = "保存成功。";
    event.target.reset();
    selectedDishFile = null;
    selectedDishBlob = null;
    selectedDishMimeType = "image/jpeg";
    imagePreview.className = "preview empty";
    imagePreview.textContent = "选择图片后预览";
    await loadAllDishes(true);
    await loadAdminDishes(document.querySelector("#adminSearchInput").value.trim(), true);
    adminMessage.textContent = "保存成功。";
  } catch (error) {
    adminMessage.textContent = friendlyError(error);
  } finally {
    submitButton.disabled = false;
  }
}

async function deleteDish(id, button) {
  if (!isAdmin()) {
    openAdminModal();
    return;
  }
  const dish = allDishes.find((item) => item.id === id);
  if (!dish) return;
  if (!window.confirm(`确认删除「${dish.name}」吗？`)) return;
  button.disabled = true;
  adminMessage.textContent = "正在删除菜品...";
  try {
    const payload = await dishImageFunctionFetch({
      method: "POST",
      body: JSON.stringify({
        action: "deleteDish",
        dishId: id,
        visitorKey: getVisitorKey(),
        adminSessionToken: sessionStorage.getItem(DISH_ADMIN_SESSION_KEY) || "",
        adminPassword: getAdminPassword()
      })
    });
    const imageCleanupFailed = payload?.imageCleanupFailed === true;
    await loadAllDishes(true);
    await loadAdminDishes(document.querySelector("#adminSearchInput").value.trim());
    if (currentView === "vote") await loadVoteDishes();
    if (currentView === "rank") await loadRankingDishes();
    if (currentView === "dislikeRank") await loadDislikeRankingDishes();
    adminMessage.textContent = imageCleanupFailed
      ? "菜品已删除，但图片清理失败，请检查 dish-images Edge Function。"
      : "菜品已删除。";
  } catch (error) {
    adminMessage.textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
}

async function deduplicateDishes() {
  if (!isAdmin()) {
    openAdminModal();
    return;
  }
  const button = document.querySelector("#deduplicateDishes");
  let dishes = [];
  try {
    dishes = await loadAllDishes(true);
  } catch (error) {
    adminMessage.textContent = friendlyError(error);
    return;
  }
  const duplicateCount = countDuplicateDishes(dishes);
  if (!duplicateCount) {
    adminMessage.textContent = "没有发现重复菜品。不同食堂的同名菜品会分别保留。";
    return;
  }
  if (!window.confirm(`发现 ${duplicateCount} 个重复菜品。每个食堂会优先保留投票数最高的记录；如相同，再比较评论点赞总数和评论数量，最后保留较早录入的记录。其余记录及其投票、评论将被删除，确认继续吗？`)) return;

  button.disabled = true;
  adminMessage.textContent = "正在检查并清除重复菜品...";
  try {
    const payload = await dishImageFunctionFetch({
      method: "POST",
      body: JSON.stringify({
        action: "deduplicateDishes",
        visitorKey: getVisitorKey(),
        adminSessionToken: sessionStorage.getItem(DISH_ADMIN_SESSION_KEY) || "",
        adminPassword: getAdminPassword()
      })
    });
    const deletedCount = Number(payload?.deleted_count || 0);
    const imageCleanupFailed = payload?.imageCleanupFailed === true;
    await loadAllDishes(true);
    await loadAdminDishes(document.querySelector("#adminSearchInput").value.trim(), true);
    if (currentView === "vote") await loadVoteDishes();
    if (currentView === "rank") await loadRankingDishes();
    if (currentView === "dislikeRank") await loadDislikeRankingDishes();
    adminMessage.textContent = deletedCount
      ? `已清除 ${deletedCount} 个重复菜品，已按投票和评论热度保留代表菜品${imageCleanupFailed ? "；部分图片清理失败，请检查安全图片服务" : ""}；今后仍可继续上传同名菜品。`
      : "没有发现重复菜品。";
  } catch (error) {
    adminMessage.textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
}

function parseBulkDishNames(value) {
  return String(value || "")
    .split(/[\s,，、;；]+/)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => name.slice(0, 120));
}

function renderBulkUploadPreview() {
  const names = parseBulkDishNames(document.querySelector("#bulkDishNames").value);
  const restaurantKey = document.querySelector("#bulkDishRestaurant").value;
  const target = document.querySelector("#bulkUploadPreview");
  const countText = `${restaurantLabel(restaurantKey)}：已识别 ${names.length} 个菜名，已选择 ${bulkDishFiles.length} 张图片。`;
  const pairs = names.slice(0, 12).map((name, index) => {
    const file = bulkDishFiles[index];
    return `<span>${index + 1}. ${escapeHtml(name)}${file ? ` → ${escapeHtml(file.name)}` : " → 等待图片"}</span>`;
  }).join("");
  target.innerHTML = `<strong>${countText}</strong>${pairs ? `<div>${pairs}</div>` : ""}`;
}

async function uploadBulkDishes(event) {
  event.preventDefault();
  if (!isAdmin()) {
    openAdminModal();
    return;
  }
  const button = document.querySelector("#bulkDishForm button[type='submit']");
  const message = document.querySelector("#bulkUploadMessage");
  const names = parseBulkDishNames(document.querySelector("#bulkDishNames").value);
  const restaurantKey = document.querySelector("#bulkDishRestaurant").value;
  if (!names.length || !bulkDishFiles.length) {
    message.textContent = "请先输入菜名并选择图片。";
    return;
  }
  if (names.length !== bulkDishFiles.length) {
    message.textContent = `菜名数量和图片数量不一致：${names.length} 个菜名，${bulkDishFiles.length} 张图片。`;
    return;
  }
  button.disabled = true;
  message.textContent = "正在批量上传...";
  const created = [];
  try {
    for (let index = 0; index < names.length; index += 1) {
      const file = bulkDishFiles[index];
      if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error(`第 ${index + 1} 张图片格式不支持。`);
      }
      message.textContent = `正在上传 ${index + 1}/${names.length}：${names[index]}`;
      const compressed = await compressImageFile(file);
      const rows = await saveDishRecord(names[index], compressed.blob, compressed.mimeType, restaurantKey, {
        admin: true
      });
      created.push(...rows);
    }
    allDishes = [...created, ...allDishes];
    await loadAllDishes(true);
    await loadAdminDishes(document.querySelector("#adminSearchInput").value.trim(), true);
    document.querySelector("#bulkDishForm").reset();
    bulkDishFiles = [];
    renderBulkUploadPreview();
    message.textContent = `批量上传完成，共新增 ${created.length} 个菜品。`;
  } catch (error) {
    message.textContent = friendlyError(error);
  } finally {
    button.disabled = false;
  }
}

function showView(view) {
  if (view === "week") view = "vote";
  currentView = view;
  weekView.classList.add("hidden");
  voteView.classList.toggle("hidden", view !== "vote");
  discussionView.classList.toggle("hidden", view !== "discussion");
  rankView.classList.toggle("hidden", view !== "rank");
  dislikeRankView.classList.toggle("hidden", view !== "dislikeRank");
  adminView.classList.toggle("hidden", view !== "admin");
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.view === view));
  const pageClickPromise = recordPageClick(view === "dislikeRank" ? "rank" : view);
  if (view === "admin") {
    loadAdminDishes(document.querySelector("#adminSearchInput").value.trim());
    if (isAdmin()) pageClickPromise.then(loadAdminAnalytics);
  }
  if (view === "vote") loadVoteDishes();
  if (view === "discussion") loadDiscussion();
  if (view === "rank") loadRankingDishes();
  if (view === "dislikeRank") loadDislikeRankingDishes();
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => showView(tab.dataset.view));
  });

  document.querySelector("#adminSearchForm").addEventListener("submit", (event) => {
    event.preventDefault();
    loadAdminDishes(document.querySelector("#adminSearchInput").value.trim(), true);
  });

  document.querySelector("#adminSearchInput").addEventListener("input", (event) => {
    clearTimeout(adminSearchTimer);
    adminSearchTimer = setTimeout(() => loadAdminDishes(event.target.value.trim(), true), 220);
  });
  document.querySelector("#adminRestaurantFilter").addEventListener("change", () => {
    loadAdminDishes(document.querySelector("#adminSearchInput").value.trim(), true);
  });

  document.querySelector("#clearAdminSearch").addEventListener("click", () => {
    document.querySelector("#adminSearchInput").value = "";
    loadAdminDishes("", true);
  });

  document.querySelector("#deduplicateDishes").addEventListener("click", deduplicateDishes);
  document.querySelector("#refreshAdminAnalytics").addEventListener("click", loadAdminAnalytics);

  document.querySelector("#dishImage").addEventListener("change", async (event) => {
    selectedDishFile = event.target.files[0] || null;
    selectedDishBlob = null;
    selectedDishMimeType = "image/jpeg";
    imagePreview.className = "preview empty";
    imagePreview.textContent = "正在处理图片...";
    if (!selectedDishFile) {
      imagePreview.textContent = "选择图片后预览";
      return;
    }
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(selectedDishFile.type)) {
      adminMessage.textContent = "请选择 jpg、png 或 webp 图片。";
      event.target.value = "";
      imagePreview.textContent = "选择图片后预览";
      return;
    }
    if (selectedDishFile.size > 12 * 1024 * 1024) {
      adminMessage.textContent = "图片不能超过 12MB。";
      event.target.value = "";
      imagePreview.textContent = "选择图片后预览";
      return;
    }
    try {
      const compressed = await compressImageFile(selectedDishFile);
      selectedDishBlob = compressed.blob;
      selectedDishMimeType = compressed.mimeType;
      imagePreview.classList.remove("empty");
      imagePreview.innerHTML = `<img src="${compressed.previewUrl}" alt="图片预览" />`;
      adminMessage.textContent = "";
    } catch {
      selectedDishBlob = selectedDishFile;
      selectedDishMimeType = selectedDishFile.type || "image/jpeg";
      const previewUrl = await readFileAsDataUrl(selectedDishFile);
      imagePreview.classList.remove("empty");
      imagePreview.innerHTML = `<img src="${previewUrl}" alt="图片预览" />`;
    }
  });

  document.querySelector("#dishForm").addEventListener("submit", createDish);

  document.querySelector("#bulkDishNames").addEventListener("input", renderBulkUploadPreview);
  document.querySelector("#bulkDishRestaurant").addEventListener("change", renderBulkUploadPreview);
  document.querySelector("#bulkDishImages").addEventListener("change", (event) => {
    bulkDishFiles = [...event.target.files];
    renderBulkUploadPreview();
  });
  document.querySelector("#bulkDishForm").addEventListener("submit", uploadBulkDishes);

  document.querySelector("#weeklyMenuForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveWeeklyMenu();
  });
  document.querySelector("#clearWeeklyMenu").addEventListener("click", clearWeeklyMenu);

  document.querySelector("#weeklyImportButton").addEventListener("click", () => {
    weeklyImportModal.classList.remove("hidden");
    weeklyImportMessage.textContent = "请选择一个 Excel 文件或菜单图片。";
    weeklyImportFile.value = "";
    weeklyImportResult = null;
    renderWeeklyImportPreview(null);
  });
  weeklyImportFile.addEventListener("change", (event) => {
    recognizeWeeklyImportFile(event.target.files[0] || null);
  });
  weeklyImportApply.addEventListener("click", applyWeeklyImport);
  document.querySelector("#weeklyImportClose").addEventListener("click", closeWeeklyImportModal);
  document.querySelector("#weeklyImportCancel").addEventListener("click", closeWeeklyImportModal);
  weeklyImportModal.addEventListener("click", (event) => {
    if (event.target === weeklyImportModal) closeWeeklyImportModal();
  });

  document.querySelectorAll(".meal-tab").forEach((button) => {
    button.addEventListener("click", () => setWeeklyMeal(button.dataset.weeklyMeal));
  });
  document.querySelectorAll("[data-weekly-restaurant]").forEach((button) => {
    button.addEventListener("click", () => setWeeklyRestaurant(button.dataset.weeklyRestaurant));
  });
  document.querySelectorAll("[data-vote-restaurant]").forEach((button) => {
    button.addEventListener("click", () => setVoteRestaurant(button.dataset.voteRestaurant));
  });
  voterGroupButton.addEventListener("click", () => {
    void openVoterGroupModal(false);
  });
  document.querySelector("#voterGroupClose").addEventListener("click", closeVoterGroupModal);
  document.querySelector("#voterGroupCancel").addEventListener("click", closeVoterGroupModal);
  voterGroupModal.addEventListener("click", (event) => {
    if (event.target === voterGroupModal) closeVoterGroupModal();
  });
  voterGroupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = voterGroupForm.querySelector("input[name='voterGroup']:checked")?.value || "";
    if (!selected || !Object.prototype.hasOwnProperty.call(voterGroupLabels, selected)) {
      voterGroupMessage.textContent = "请选择 G10、G11、G12 或匿名。";
      return;
    }
    localStorage.setItem(VOTER_GROUP_KEY, selected);
    updateVoterGroupButton();
    finishVoterGroupModal(selected);
  });
  document.querySelector("#securityCheckCancel").addEventListener("click", () => {
    finishSecurityCheck(new Error("security verification cancelled"));
  });
  document.querySelectorAll("[data-ranking-mode]").forEach((button) => {
    button.addEventListener("click", () => setRankingMode(button.dataset.rankingMode));
  });
  document.querySelectorAll("[data-dislike-ranking-mode]").forEach((button) => {
    button.addEventListener("click", () => setDislikeRankingMode(button.dataset.dislikeRankingMode));
  });

  document.querySelector("#openDiscussionComposer").addEventListener("click", () => {
    document.querySelector("#discussionForm").classList.remove("hidden");
    document.querySelector("#discussionInput").focus();
  });
  document.querySelector("#cancelDiscussionComposer").addEventListener("click", () => {
    const form = document.querySelector("#discussionForm");
    form.reset();
    form.classList.add("hidden");
  });
  document.querySelector("#discussionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const input = document.querySelector("#discussionInput");
    const content = input.value.trim();
    const restaurantScope = form.querySelector('input[name="discussionScope"]:checked')?.value || "";
    if (!content) {
      discussionMessage.textContent = "请输入意见内容。";
      return;
    }
    if (!restaurantScope) {
      discussionMessage.textContent = "请选择303荷特宝、299七立方或两者皆有。";
      return;
    }
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    try {
      await addDiscussionComment(null, content, restaurantScope);
      form.reset();
      form.classList.add("hidden");
      await loadDiscussion();
      discussionMessage.textContent = "意见已发布。";
    } catch (error) {
      discussionMessage.textContent = friendlyError(error);
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#commentClose").addEventListener("click", closeCommentModal);
  commentModal.addEventListener("click", (event) => {
    if (event.target === commentModal) closeCommentModal();
  });

  document.querySelector("#adminLoginButton").addEventListener("click", () => {
    if (isAdmin()) {
      showView("admin");
      return;
    }
    openAdminModal();
  });

  document.querySelector("#adminModalClose").addEventListener("click", () => adminModal.classList.add("hidden"));
  adminModal.addEventListener("click", (event) => {
    if (event.target === adminModal) adminModal.classList.add("hidden");
  });

  document.querySelector("#adminLoginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.querySelector("#adminUsername").value.trim();
    const password = document.querySelector("#adminPassword").value;
    const button = event.currentTarget.querySelector("button[type='submit']");
    if (username !== CONFIG.adminUsername || !password) {
      adminLoginMessage.textContent = "账号或密码不正确。";
      return;
    }
    button.disabled = true;
    adminLoginMessage.textContent = "正在验证...";
    try {
      await fetchAdminAnalytics(password);
      setAdmin(true, password);
      adminModal.classList.add("hidden");
      showView("admin");
    } catch (error) {
      const message = String(error?.message || "");
      adminLoginMessage.textContent = /human verification|security verification|Turnstile|Failed to fetch|secure action service|\b110\d{3}\b/i.test(message)
        ? friendlyError(error)
        : "账号或密码不正确。";
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#adminLogoutButton").addEventListener("click", () => {
    setAdmin(false);
    if (currentView === "admin") showView("vote");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!commentModal.classList.contains("hidden")) closeCommentModal();
      if (!voterGroupModal.classList.contains("hidden")) closeVoterGroupModal();
      if (!securityCheckModal.classList.contains("hidden")) {
        finishSecurityCheck(new Error("security verification cancelled"));
      }
      if (!adminModal.classList.contains("hidden")) adminModal.classList.add("hidden");
      if (!weeklyImportModal.classList.contains("hidden")) closeWeeklyImportModal();
    }
  });
}

async function init() {
  sessionStorage.removeItem(ADMIN_STATE_KEY);
  weeklyMenus = createEmptyWeeklyMenus();
  bindEvents();
  updateAdminState();
  updateVoterGroupButton();
  void recordDeviceVisit();
  void recordPageClick(currentView);
  renderBulkUploadPreview();
  updateRankingPeriod();
  updateRankingPeriod("", "", "dislikeRankingPeriod");
  try {
    await loadAllDishes(true);
    await Promise.all([loadVoteDishes(), loadRankingDishes(), loadDiscussion()]);
  } catch (error) {
    adminMessage.textContent = friendlyError(error);
    weeklyMessage.textContent = friendlyError(error);
    voteMessage.textContent = friendlyError(error);
    discussionMessage.textContent = friendlyError(error);
    rankMessage.textContent = friendlyError(error);
    dislikeRankMessage.textContent = friendlyError(error);
  }
}

init();
