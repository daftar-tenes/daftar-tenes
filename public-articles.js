
document.addEventListener("DOMContentLoaded", async function () {

  const sections = {
    "المجتمع": "society",
    "المجتمع": "city",
    "الثقافة": "culture",
    "الذاكرة": "memory",
    "دفاتر الرأي": "opinion"
  };

  const sectionNames = {
    "المجتمع": "دفاتر المجتمع",
    "المدينة": "دفاتر المدينة",
    "الثقافة": "دفاتر الثقافة",
    "الذاكرة": "دفاتر الذاكرة",
    "دفاتر الرأي": "دفاتر الرأي"
  };

  // التأكد من وجود اتصال بقاعدة البيانات
  if (typeof supabaseClient === "undefined") {
    console.error("لم يتم العثور على اتصال Supabase.");
    return;
  }

  try {

    // جلب المقالات المنشورة
    const { data: articles, error } = await supabaseClient
      .from("articles")
      .select("id, title, category, excerpt, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    console.log("المقالات المحملة:", articles);

    // لا نحذف البطاقات القديمة إلا بعد نجاح الاتصال
    Object.values(sections).forEach(function (id) {
      const section = document.getElementById(id);

      if (section) {
        section.querySelectorAll(".card").forEach(function (card) {
          card.remove();
        });
      }
    });

    // عرض المقالات
    articles.forEach(function (article) {

      const sectionId = sections[article.category];
      const section = document.getElementById(sectionId);

      if (!section) {
        console.warn("تصنيف غير معروف:", article.category);
        return;
      }

      const card = document.createElement("div");
      card.className = "card";

      const category = document.createElement("small");
      category.textContent = sectionNames[article.category];

      const title = document.createElement("h3");
      title.textContent = article.title;

      const excerpt = document.createElement("p");
      excerpt.textContent = article.excerpt || "";

      const link = document.createElement("a");
      link.className = "read-link";
      link.href = "article.html?id=" + encodeURIComponent(article.id);
      link.textContent = "اقرأ المقال ←";

      card.append(category, title, excerpt, link);
      section.appendChild(card);

    });

  } catch (error) {
    console.error("حدث خطأ أثناء تحميل المقالات:", error);
  }

});
// تشغيل أرشيف دفاتر تنس
async function loadArchive() {

  const results = document.getElementById("archiveResults");
  const searchInput = document.getElementById("archiveSearch");
  const categorySelect = document.getElementById("archiveCategory");

  if (!results || !searchInput || !categorySelect) return;

  results.textContent = "جاري تحميل الأرشيف...";

  const { data: articles, error } = await supabaseClient
    .from("articles")
    .select("id, title, category, excerpt, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ الأرشيف:", error);
    results.textContent = "تعذر تحميل الأرشيف حالياً.";
    return;
  }

  function displayArchive() {

    const search = searchInput.value.trim().toLowerCase();
    const category = categorySelect.value;

    const filtered = articles.filter(function(article) {

      const matchesSearch =
        (
  (article.title || "") + " " +
  (article.excerpt || "")
).toLowerCase().includes(search);

      const matchesCategory =
        !category || article.category === category;

      return matchesSearch && matchesCategory;
    });

    results.replaceChildren();

    if (filtered.length === 0) {
      results.textContent = "لا توجد مقالات مطابقة للبحث.";
      return;
    }

    filtered.forEach(function(article) {

      const card = document.createElement("div");
      card.className = "card";

      const title = document.createElement("h3");
      title.textContent = article.title;

      const excerpt = document.createElement("p");
      excerpt.textContent = article.excerpt || "";

      const date = document.createElement("small");
      date.textContent = article.created_at
        ? new Date(article.created_at).toLocaleDateString("ar-DZ")
        : "";

      const link = document.createElement("a");
      link.href = "article.html?id=" + encodeURIComponent(article.id);
      link.className = "read-link";
      link.textContent = "اقرأ المقال ←";

      card.append(title, excerpt, date, link);
      results.appendChild(card);

    });
  }

  searchInput.addEventListener("input", displayArchive);
  categorySelect.addEventListener("change", displayArchive);

  displayArchive();
}

document.addEventListener("DOMContentLoaded", loadArchive);

