const STORAGE_KEY = "daftar-tenes-articles-v1";
const starterArticles = [
  {id:"seed-1",title:"الميناء: أكثر من فضاء للعمل",category:"البحر والميناء",excerpt:"قراءة في العلاقات الاجتماعية وشبكات التواصل التي تتشكل حول النشاط البحري.",body:"ليس الميناء مجرد فضاء اقتصادي تُفرغ فيه الشباك وتُحمّل فيه السلع؛ إنه أيضاً فضاء اجتماعي تتقاطع فيه العلاقات والخبرات والانتماءات.\\n\\nتتشكل داخله روابط يومية بين البحارة والعمال والمتعاملين، وقد تنتقل بعض هذه العلاقات إلى أحياء المدينة وفضاءاتها الأخرى.\\n\\nإن فهم الميناء يقتضي النظر إليه باعتباره جزءاً من النسيج الاجتماعي للمدينة، لا مجرد منشأة على الساحل.",author:"هيئة التحرير",date:"16 ديسمبر 2026"},
  {id:"seed-2",title:"من يملك ذاكرة المدينة؟",category:"تاريخ تنس",excerpt:"كيف تتحول بعض الحكايات إلى ذاكرة مشتركة، بينما تختفي أحداث وشخصيات من رواية المكان؟",body:"ذاكرة المدينة ليست سجلاً محايداً لكل ما حدث فيها. إنها تتشكل عبر الحكايات والصور والشهادات وما تختار الجماعة الاحتفاظ به.\\n\\nومن هنا يبرز سؤال التوثيق: كيف نمنح الأجيال القادمة فرصة التعرف إلى تاريخ مدينتهم من مصادر متعددة؟\\n\\nإن كتابة الذاكرة المحلية مسؤولية تتطلب الإصغاء إلى مختلف الأصوات، والتحقق من الروايات، والتمييز بين الشهادة والانطباع.",author:"هيئة التحرير",date:"16 ديسمبر 2026"},
  {id:"seed-3",title:"المقهى بوصفه فضاءً اجتماعياً",category:"المجتمع",excerpt:"ما الذي يحدث حين يصبح المقهى مكاناً لتبادل الأخبار والآراء وصناعة العلاقات؟",body:"في كثير من المدن، لا يؤدي المقهى وظيفة الاستراحة فقط؛ بل يتحول إلى فضاء للقاء وتبادل الأخبار ومناقشة الشأن العام.\\n\\nيمكن دراسة هذه الفضاءات من خلال طبيعة العلاقات التي تنشأ فيها، ومن يشارك في الحديث، وكيف تنتقل الأفكار من جلسة إلى أخرى.\\n\\nلكن فهم المقهى يتطلب ملاحظة ميدانية، لا الاكتفاء بالأحكام العامة.",author:"هيئة التحرير",date:"16 ديسمبر 2026"}
];
let articles = loadArticles();
let activeCategory = "الكل";
const categories = ["الكل","المجتمع","تاريخ تنس","البحر والميناء","العمران والمدينة","ثقافة وفكر","اقتصاد وتنمية"];
const $ = (id) => document.getElementById(id);
function loadArticles(){try{const saved=localStorage.getItem(STORAGE_KEY);return saved?JSON.parse(saved):starterArticles.slice()}catch{return starterArticles.slice()}}
function saveArticles(){localStorage.setItem(STORAGE_KEY,JSON.stringify(articles))}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderFilters(){
  $("categoryFilters").innerHTML=categories.map(c=>`<button class="filter-btn ${c===activeCategory?"active":""}" data-category="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join("");
  $("categoryFilters").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;renderFilters();renderArticles()}));
}
function renderArticles(){
  const q=$("searchInput").value.trim().toLowerCase();
  const list=articles.filter(a=>(activeCategory==="الكل"||a.category===activeCategory)&&[a.title,a.excerpt,a.body,a.category].join(" ").toLowerCase().includes(q));
  $("articleGrid").innerHTML=list.map(a=>`<article class="article-card" data-id="${escapeHTML(a.id)}" tabindex="0" role="button" aria-label="اقرأ ${escapeHTML(a.title)}"><div class="card-top"></div><div class="card-content"><div class="card-meta"><span>${escapeHTML(a.category)}</span><span>${escapeHTML(a.date||"")}</span></div><h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.excerpt)}</p><span class="read-more">اقرأ المقال ←</span></div></article>`).join("");
  $("emptyState").hidden=list.length!==0;
  $("articleGrid").querySelectorAll(".article-card").forEach(card=>{
    const open=()=>showArticle(card.dataset.id);
    card.addEventListener("click",open);card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}});
  });
}
function showArticle(id){
  const a=articles.find(x=>x.id===id);if(!a)return;
  $("articleContent").innerHTML=`<span class="article-view-category">${escapeHTML(a.category)}</span><h2 class="article-view-title">${escapeHTML(a.title)}</h2><div class="article-view-meta">بقلم ${escapeHTML(a.author||"هيئة التحرير")} · ${escapeHTML(a.date||"")}</div><div class="article-view-body">${escapeHTML(a.body)}</div>`;
  $("articleDialog").showModal();
}
function openAdmin(){renderAdminList();$("adminDialog").showModal()}
function resetForm(){$("articleForm").reset();$("editId").value="";$("articleAuthor").value="هيئة التحرير"}
function renderAdminList(){
  $("adminArticleList").innerHTML=articles.map(a=>`<div class="admin-item"><span>${escapeHTML(a.title)}</span><span class="admin-item-actions"><button data-edit="${escapeHTML(a.id)}">تعديل</button><button data-delete="${escapeHTML(a.id)}">حذف</button></span></div>`).join("")||"<p>لا توجد مقالات.</p>";
  $("adminArticleList").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editArticle(b.dataset.edit)));
  $("adminArticleList").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteArticle(b.dataset.delete)));
}
function editArticle(id){
  const a=articles.find(x=>x.id===id);if(!a)return;
  $("editId").value=a.id;$("articleTitle").value=a.title;$("articleCategory").value=a.category;$("articleExcerpt").value=a.excerpt;$("articleBody").value=a.body;$("articleAuthor").value=a.author||"هيئة التحرير";
  $("articleTitle").focus();
}
function deleteArticle(id){if(!confirm("هل تريد حذف هذا المقال من هذا الجهاز؟"))return;articles=articles.filter(a=>a.id!==id);saveArticles();renderAdminList();renderArticles()}
$("articleForm").addEventListener("submit",e=>{
  e.preventDefault();
  const id=$("editId").value||"article-"+Date.now();
  const old=articles.find(a=>a.id===id);
  const article={id,title:$("articleTitle").value.trim(),category:$("articleCategory").value,excerpt:$("articleExcerpt").value.trim(),body:$("articleBody").value.trim(),author:$("articleAuthor").value.trim()||"هيئة التحرير",date:old?.date||new Intl.DateTimeFormat("ar-DZ",{day:"numeric",month:"long",year:"numeric"}).format(new Date())};
  if(old)articles=articles.map(a=>a.id===id?article:a);else articles.unshift(article);
  saveArticles();resetForm();renderAdminList();renderArticles();alert("تم حفظ المقال على هذا الجهاز.");
});
$("adminOpen").addEventListener("click",openAdmin);
$("menuToggle").addEventListener("click",()=>$("topNav")?.classList.toggle("open"));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.close).close()));
$("searchInput").addEventListener("input",renderArticles);
$("resetForm").addEventListener("click",resetForm);
$("exportBtn").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify(articles,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="daftar-tenes-backup.json";a.click();URL.revokeObjectURL(url);
});
$("year").textContent=new Date().getFullYear();
renderFilters();renderArticles();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
