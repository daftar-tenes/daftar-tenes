
"use strict";

// =====================================
// دفاتر تنس - لوحة الإدارة
// =====================================

// 1. التأكد من وجود اتصال Supabase
if (
  typeof supabaseClient === "undefined" ||
  !supabaseClient ||
  !supabaseClient.auth
) {
  alert("تعذر الاتصال بـ Supabase. تحقق من ملف supabase-config.js");
  throw new Error("Supabase client غير موجود");
}

// =====================================
// 2. عناصر الواجهة
// =====================================

const $ = id => document.getElementById(id);

const loginPanel = $("loginPanel");
const loginForm = $("loginForm");
const emailInput = $("email");
const passwordInput = $("password");
const loginMessage = $("loginMessage");

const recoveryPanel = $("recoveryPanel");
const recoveryForm = $("recoveryForm");
const recoveryEmail = $("recoveryEmail");
const recoveryMessage = $("recoveryMessage");
const forgotPasswordBtn = $("forgotPasswordBtn");
const backToLoginBtn = $("backToLoginBtn");

const resetPanel = $("resetPanel");
const resetForm = $("resetForm");
const newPassword = $("newPassword");
const confirmPassword = $("confirmPassword");
const resetMessage = $("resetMessage");

const dashboard = $("dashboard");
const accountInfo = $("accountInfo");
const logoutBtn = $("logoutBtn");

const articleForm = $("articleForm");
const articleId = $("articleId");
const titleInput = $("title");
const categoryInput = $("category");
const excerptInput = $("excerpt");
const contentInput = $("content");
const authorInput = $("author");
const reviewerInput = $("reviewer");
const previewBtn = $("previewBtn");
const saveDraftBtn = $("saveDraftBtn");
const publishBtn = $("publishBtn");
const cancelEditBtn = $("cancelEditBtn");
const previewArea = $("previewArea");
const adminMessage = $("adminMessage");
const articlesList = $("articlesList");

const submissionsPanel = $("submissionsPanel");
const refreshSubmissionsBtn = $("refreshSubmissionsBtn");
const submissionsMessage = $("submissionsMessage");
const submissionsList = $("submissionsList");

// =====================================
// 3. متغيرات عامة
// =====================================

let currentUser = null;
let isAdmin = false;
let articlesCache = [];
let submissionsCache = [];
let initializationComplete = false;
let isSaving = false;

// الاسم الافتراضي لمقالات هيئة التحرير
const EDITORIAL_AUTHOR = "هيئة التحرير";

// =====================================
// 4. أدوات مساعدة
// =====================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(element, message, type = "success") {
  if (!element) return;

  element.textContent = message;
  element.className = "message " + type;
  element.style.display = "block";
  element.hidden = false;
}

function hideMessage(element) {
  if (!element) return;

  element.textContent = "";
  element.style.display = "none";
  element.hidden = true;
}

function hideAllPanels() {
  [loginPanel, recoveryPanel, resetPanel, dashboard].forEach(panel => {
    if (!panel) return;

    panel.hidden = true;
    panel.classList.add("hidden");
    panel.style.display = "none";
  });
}

function showPanel(panel) {
  hideAllPanels();

  if (!panel) return;

  panel.hidden = false;
  panel.classList.remove("hidden");
  panel.style.display = "block";
}

function showLogin() {
  showPanel(loginPanel);
}

function showRecovery() {
  hideMessage(recoveryMessage);
  showPanel(recoveryPanel);

  if (recoveryEmail && emailInput && emailInput.value) {
    recoveryEmail.value = emailInput.value;
  }
}

function showReset() {
  hideMessage(resetMessage);
  showPanel(resetPanel);
}

function showDashboard() {
  showPanel(dashboard);

  if (accountInfo && currentUser) {
    accountInfo.textContent =
      currentUser.email || "حساب المدير";
  }
}

function formatDate(dateValue) {
  if (!dateValue) return "غير محدد";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "غير محدد";
  }

  return date.toLocaleDateString("ar-DZ", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function formatDateTime(dateValue) {
  if (!dateValue) return "غير محدد";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "غير محدد";
  }

  return date.toLocaleString("ar-DZ");
}

function setButtonsDisabled(disabled) {
  [saveDraftBtn, publishBtn].forEach(button => {
    if (button) button.disabled = disabled;
  });
}

function getArticleFormData(published) {
  return {
    title: titleInput ? titleInput.value.trim() : "",
    category: categoryInput ? categoryInput.value : "",
    excerpt: excerptInput ? excerptInput.value.trim() : "",
    content: contentInput ? contentInput.value.trim() : "",
    author_name: authorInput
      ? authorInput.value.trim()
      : EDITORIAL_AUTHOR,
    editor_name: reviewerInput
      ? reviewerInput.value.trim()
      : "",
    published
  };
}
function validateArticle(data) {
  if (!data.title) {
    showMessage(adminMessage, "يرجى إدخال عنوان المقال.", "error");
    return false;
  }

  if (!data.content) {
    showMessage(adminMessage, "يرجى إدخال محتوى المقال.", "error");
    return false;
  }

  return true;
}

// =====================================
// 5. التحقق من صلاحية المدير
// =====================================

async function verifyAdmin() {
  try {
    const { data, error } = await supabaseClient.rpc("is_admin");

    if (error) {
      console.error("خطأ التحقق من المدير:", error);
      return false;
    }

    return data === true;
  } catch (error) {
    console.error("تعذر التحقق من صلاحية المدير:", error);
    return false;
  }
}

// =====================================
// 6. معاينة المقال
// =====================================

function previewArticle() {
  if (!previewArea) return;

  const data = getArticleFormData(false);
  const authorName = data.author_name || EDITORIAL_AUTHOR;
const reviewerName = data.editor_name || "";

  if (!data.title && !data.content) {
    showMessage(adminMessage, "أدخل عنوان المقال ومحتواه أولاً.", "error");
    return;
  }

  previewArea.innerHTML = `
    <div class="article-preview">
      <h2>${escapeHTML(data.title)}</h2>
      <p>${escapeHTML(data.excerpt)}</p>
      <div class="preview-content">
        ${escapeHTML(data.content).replace(/\n/g, "<br>")}
      </div>
      <p>تحرير: ${escapeHTML(authorName)}</p>
${reviewerName ? `<p>مراجعة: ${escapeHTML(reviewerName)}</p>` : ""}
    </div>
  `;

  previewArea.hidden = false;
  previewArea.classList.remove("hidden");
  previewArea.style.display = "block";
}

// =====================================
// 7. إعادة ضبط نموذج المقال
// =====================================

function resetArticleForm() {
  if (articleForm) articleForm.reset();

  if (articleId) articleId.value = "";

  if (previewArea) {
    previewArea.innerHTML = "";
    previewArea.hidden = true;
    previewArea.classList.add("hidden");
    previewArea.style.display = "none";
  }

  if (cancelEditBtn) {
    cancelEditBtn.style.display = "none";
  }

  
}

// =====================================
// 8. تحميل المقالات
// =====================================

async function loadArticles() {
  if (!isAdmin || !articlesList) return;

  articlesList.innerHTML = "<p>جارٍ تحميل المقالات...</p>";

  const { data, error } = await supabaseClient
    .from("articles")
    .select("*")
    
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ تحميل المقالات:", error);
    articlesList.innerHTML = "<p>تعذر تحميل المقالات.</p>";
    showMessage(adminMessage, "تعذر تحميل المقالات: " + error.message, "error");
    return;
  }

  articlesCache = data || [];
  renderArticles();
}

function renderArticles() {
  if (!articlesList) return;

  if (!articlesCache.length) {
    articlesList.innerHTML = "<p>لا توجد مقالات حالياً.</p>";
    return;
  }

  articlesList.innerHTML = articlesCache.map(article => {
    const status = article.published ? "منشور" : "مسودة";
    const statusClass = article.published ? "published" : "draft";
    const authorName = article.author_name || EDITORIAL_AUTHOR;
const reviewerName = article.editor_name || "";

    return `
      <div class="article-item" data-id="${escapeHTML(article.id)}">
        <h3>${escapeHTML(article.title)}</h3>

        <p>
  محرر المقال: ${escapeHTML(authorName)}
</p>

<p>
  مراجع المقال: ${escapeHTML(reviewerName || "لم يحدد")}
</p>

        <p>
          التصنيف: ${escapeHTML(article.category || "غير مصنف")}
        </p>

        <p>
          الحالة:
          <span class="${statusClass}">${status}</span>
        </p>

        <p>
          تاريخ الإنشاء: ${formatDate(article.created_at)}
        </p>

        <p>
          تاريخ النشر: ${formatDate(article.published_at)}
        </p>

        <div class="article-actions">
          <button type="button" data-action="edit-article"
            data-id="${escapeHTML(article.id)}">
            تعديل
          </button>

          <button type="button" data-action="delete-article"
            data-id="${escapeHTML(article.id)}">
            حذف
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// =====================================
// 9. تعديل مقال
// =====================================

function editArticle(id) {
  const article = articlesCache.find(item => String(item.id) === String(id));

  if (!article) {
    showMessage(adminMessage, "لم يتم العثور على المقال.", "error");
    return;
  }

  if (articleId) articleId.value = article.id;
  if (titleInput) titleInput.value = article.title || "";
  if (categoryInput) categoryInput.value = article.category || "";
  if (excerptInput) excerptInput.value = article.excerpt || "";
  if (contentInput) contentInput.value = article.content || "";

  if (authorInput) {
  authorInput.value = article.author_name || EDITORIAL_AUTHOR;
}

if (reviewerInput) {
  reviewerInput.value = article.editor_name || "";
}

  if (cancelEditBtn) {
    cancelEditBtn.style.display = "inline-block";
  }

  hideMessage(adminMessage);

  if (articleForm) {
    articleForm.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

// =====================================
// 10. حفظ مقال
// =====================================

async function saveArticle(published) {
  if (!isAdmin || isSaving) return;

  hideMessage(adminMessage);

  const data = getArticleFormData(published);

  if (!validateArticle(data)) return;

  const editingId = articleId ? articleId.value : "";

  isSaving = true;
  setButtonsDisabled(true);

  try {
    const now = new Date().toISOString();

    const articleData = {
      title: data.title,
      category: data.category,
      excerpt: data.excerpt,
      content: data.content,
      editor_name: data.editor_name,
      published: published
    };

    if (editingId) {
      const existingArticle = articlesCache.find(
        item => String(item.id) === String(editingId)
      );

      // الاحتفاظ باسم الكاتب الأصلي عند تعديل المقال
      articleData.author_name =
  data.author_name || EDITORIAL_AUTHOR;

      if (published) {
        articleData.published_at =
          existingArticle && existingArticle.published_at
            ? existingArticle.published_at
            : now;
      } else {
        articleData.published_at = null;
      }

      const { error } = await supabaseClient
        .from("articles")
        .update(articleData)
        .eq("id", editingId);

      if (error) throw error;

      showMessage(
        adminMessage,
        published ? "تم تحديث المقال ونشره بنجاح." : "تم حفظ التعديلات كمسودة.",
        "success"
      );
    } else {
      // كل مقال جديد ينشئه المدير يكون باسم هيئة التحرير
      articleData.author_name =
  data.author_name || EDITORIAL_AUTHOR;
      articleData.published_at = published ? now : null;

      const { error } = await supabaseClient
        .from("articles")
        .insert([articleData]);

      if (error) throw error;

      showMessage(
        adminMessage,
        published ? "تم نشر المقال بنجاح." : "تم حفظ المقال كمسودة.",
        "success"
      );
    }

    resetArticleForm();
    await loadArticles();

  } catch (error) {
    console.error("خطأ حفظ المقال:", error);

    showMessage(
      adminMessage,
      "تعذر حفظ المقال: " + error.message,
      "error"
    );
  } finally {
    isSaving = false;
    setButtonsDisabled(false);
  }
}

// =====================================
// 11. حذف مقال
// =====================================

async function deleteArticle(id) {
  if (!isAdmin) return;

  const confirmed = confirm("هل أنت متأكد من حذف هذا المقال؟");

  if (!confirmed) return;

  try {
    const { error } = await supabaseClient
      .from("articles")
      .delete()
      .eq("id", id);

    if (error) throw error;

    showMessage(adminMessage, "تم حذف المقال بنجاح.", "success");

    await loadArticles();

  } catch (error) {
    console.error("خطأ حذف المقال:", error);

    showMessage(
      adminMessage,
      "تعذر حذف المقال: " + error.message,
      "error"
    );
  }
}

// =====================================
// 12. تحميل مساهمات القراء
// =====================================

async function loadSubmissions() {
  if (!isAdmin || !submissionsList) return;

  submissionsList.innerHTML = "<p>جارٍ تحميل المساهمات...</p>";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select(`
      id,
      author_name,
      author_email,
      title,
      category,
      excerpt,
      content,
      status,
      created_at,
      converted_to_article_id
        `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ تحميل المساهمات:", error);

    submissionsList.innerHTML = "<p>تعذر تحميل المساهمات.</p>";

    showMessage(
      submissionsMessage,
      "تعذر تحميل المساهمات: " + error.message,
      "error"
    );

    return;
  }

  submissionsCache = data || [];

  submissionsCache.sort((a, b) => {
    if (a.status === "pending" && b.status !== "pending") return -1;
    if (a.status !== "pending" && b.status === "pending") return 1;
    return new Date(b.created_at) - new Date(a.created_at);
  });

  renderSubmissions();
}

// =====================================
// 13. عرض مساهمات القراء
// =====================================

function renderSubmissions() {
  if (!submissionsList) return;

  if (!submissionsCache.length) {
    submissionsList.innerHTML = "<p>لا توجد مساهمات حالياً.</p>";
    return;
  }

  submissionsList.innerHTML = submissionsCache.map(submission => {
    let statusText = "قيد المراجعة";

    if (submission.status === "accepted") statusText = "مقبولة";
    if (submission.status === "rejected") statusText = "مرفوضة";

    return `
      <div class="submission-item"
        data-id="${escapeHTML(submission.id)}">

        <h3>${escapeHTML(submission.title)}</h3>

        <p>
          الكاتب: ${escapeHTML(submission.author_name)}
        </p>

        <p>
          البريد: ${escapeHTML(submission.author_email)}
        </p>

        <p>
          التصنيف: ${escapeHTML(submission.category || "غير مصنف")}
        </p>

        <p>
          تاريخ الإرسال: ${formatDateTime(submission.created_at)}
        </p>

        <p>
          الحالة: ${escapeHTML(statusText)}
        </p>

        <div class="submission-content" hidden>
          <p>${escapeHTML(submission.excerpt || "")}</p>
          <div>${escapeHTML(submission.content || "").replace(/\n/g, "<br>")}</div>
        </div>

        <div class="submission-actions">
          <button type="button" data-action="toggle-submission"
            data-id="${escapeHTML(submission.id)}">
            عرض المحتوى
          </button>

          ${
            submission.status === "pending"
              ? `
                <button type="button" data-action="accept-submission"
                  data-id="${escapeHTML(submission.id)}">
                  قبول وتحويل إلى مسودة
                </button>

                <button type="button" data-action="reject-submission"
                  data-id="${escapeHTML(submission.id)}">
                  رفض
                </button>
              `
              : ""
          }
        </div>
      </div>
    `;
  }).join("");
}

// =====================================
// 14. إظهار وإخفاء محتوى المساهمة
// =====================================

function toggleSubmission(id) {
  const item = submissionsList.querySelector(
    `.submission-item[data-id="${CSS.escape(String(id))}"]`
  );

  if (!item) return;

  const content = item.querySelector(".submission-content");

  if (!content) return;

  content.hidden = !content.hidden;
}

// =====================================
// 15. قبول مساهمة وتحويلها إلى مقال
// =====================================

async function acceptSubmission(id) {
  if (!isAdmin) return;

  const confirmed = confirm(
    "هل تريد قبول هذه المساهمة وتحويلها إلى مسودة في المقالات؟"
  );

  if (!confirmed) return;

  hideMessage(submissionsMessage);

  try {
    const { error } = await supabaseClient.rpc(
      "convert_submission_to_article",
      {
        p_submission_id: id
      }
    );

    if (error) throw error;

    showMessage(
      submissionsMessage,
      "تم قبول المساهمة وتحويلها بنجاح.",
      "success"
    );

    await loadSubmissions();
    await loadArticles();

  } catch (error) {
    console.error("خطأ تحويل المساهمة:", error);

    showMessage(
      submissionsMessage,
      "تعذر تحويل المساهمة: " + error.message,
      "error"
    );
  }
}

// =====================================
// 16. رفض مساهمة
// =====================================

async function rejectSubmission(id) {
  if (!isAdmin) return;

  const confirmed = confirm("هل تريد رفض هذه المساهمة؟");

  if (!confirmed) return;

  hideMessage(submissionsMessage);

  try {
    const { error } = await supabaseClient
      .from("submissions")
      .update({ status: "rejected" })
      .eq("id", id)
      .eq("status", "pending");

    if (error) throw error;

    showMessage(
      submissionsMessage,
      "تم رفض المساهمة.",
      "success"
    );

    await loadSubmissions();

  } catch (error) {
    console.error("خطأ رفض المساهمة:", error);

    showMessage(
      submissionsMessage,
      "تعذر رفض المساهمة: " + error.message,
      "error"
    );
  }
}

// =====================================
// ربط أزرار إدارة مساهمات القراء
// =====================================

if (submissionsList) {
  submissionsList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button || !submissionsList.contains(button)) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "toggle-submission") {
      toggleSubmission(id);
    }

    if (action === "accept-submission") {
      acceptSubmission(id);
    }

    if (action === "reject-submission") {
      rejectSubmission(id);
    }
  });
}

// =====================================
// 17. تسجيل الدخول
// =====================================

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    hideMessage(loginMessage);

    const email = emailInput ? emailInput.value.trim() : "";
    const password = passwordInput ? passwordInput.value : "";

    if (!email || !password) {
      showMessage(
        loginMessage,
        "يرجى إدخال البريد الإلكتروني وكلمة المرور.",
        "error"
      );
      return;
    }

    const submitButton = loginForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      currentUser = data.user;

      const authorized = await verifyAdmin();

      if (!authorized) {
        await supabaseClient.auth.signOut();

        currentUser = null;
        isAdmin = false;

        showMessage(
          loginMessage,
          "تم تسجيل الدخول، لكن هذا الحساب لا يملك صلاحية الإدارة.",
          "error"
        );

        return;
      }

      isAdmin = true;

      showDashboard();

      await loadArticles();
      await loadSubmissions();

    } catch (error) {
      console.error("خطأ تسجيل الدخول:", error);

      showMessage(
        loginMessage,
        "تعذر تسجيل الدخول: " + error.message,
        "error"
      );
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// =====================================
// 18. استعادة كلمة المرور
// =====================================

if (forgotPasswordBtn) {
  forgotPasswordBtn.addEventListener("click", () => {
    showRecovery();
  });
}

if (backToLoginBtn) {
  backToLoginBtn.addEventListener("click", () => {
    hideMessage(loginMessage);
    showLogin();
  });
}
// =====================================
// ربط أزرار المقالات
// =====================================

if (previewBtn) {
  previewBtn.addEventListener("click", previewArticle);
}

if (saveDraftBtn) {
  saveDraftBtn.addEventListener("click", () => {
    saveArticle(false);
  });
}

if (publishBtn) {
  publishBtn.addEventListener("click", () => {
    saveArticle(true);
  });
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener("click", resetArticleForm);
}
   // =====================================
// ربط أزرار تعديل وحذف المقالات
// =====================================

if (articlesList) {
  articlesList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button || !articlesList.contains(button)) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit-article") {
      editArticle(id);
    }

    if (action === "delete-article") {
      deleteArticle(id);
    }
  });
}