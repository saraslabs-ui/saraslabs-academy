const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

menuToggle?.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

mainNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
  });
});

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();


// Live published course catalogue
(async()=>{const host=document.getElementById("publishedCourses");if(!host)return;try{const base=window.SARAS_ACADEMY_API_BASE||"https://saraslabs-academy-api-sg.onrender.com";const response=await fetch(base+"/courses");if(!response.ok)throw new Error("Courses unavailable");const courses=await response.json();host.innerHTML=courses.length?courses.map(c=>`<article class="learning-card"><span class="course-tag">PUBLISHED COURSE</span><h3>${String(c.title||"").replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]))}</h3><p>${String(c.description||"Explore this course from SARASLabs Academy.").replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]))}</p><div class="topic-list"><span>${Number(c.lesson_count||0)} lessons</span><span>₹${Number(c.price||0).toLocaleString("en-IN",{minimumFractionDigits:2})}</span></div><a href="student-login.html">Login / Enrol <b>↗</b></a></article>`).join(""):'<p class="muted">New courses are coming soon. Please check back shortly.</p>';}catch{host.innerHTML='<p class="muted">Published courses could not be loaded right now. Please try again shortly.</p>';}})();
