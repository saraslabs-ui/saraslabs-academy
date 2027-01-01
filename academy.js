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


// Live published course catalogue and homepage featured-course advertisement
(async()=>{
  const host=document.getElementById("publishedCourses");
  const featured=document.getElementById("featuredCourseSection");
  const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  try{
    const base=window.SARAS_ACADEMY_API_BASE||"https://saraslabs-academy-api-sg.onrender.com";
    const response=await fetch(base+"/courses");
    if(!response.ok)throw new Error("Courses unavailable");
    const courses=await response.json();
    if(!Array.isArray(courses))throw new Error("Invalid course response");
    if(courses.length&&featured){
      const course=courses.find(c=>/python\s*basics/i.test(c.title||""))||courses[0];
      const title=document.getElementById("featuredCourseTitle");
      const description=document.getElementById("featuredCourseDescription");
      const price=document.getElementById("featuredCoursePrice");
      if(title)title.textContent=course.title||"Featured course";
      if(description)description.textContent=course.description||"Build practical skills with SARASLabs Academy.";
      if(price)price.textContent="₹"+Number(course.price||499).toLocaleString("en-IN",{maximumFractionDigits:2});
      const art=featured.querySelector(".featured-course-art");
      const photoUrl=course.ad_media_url||course.thumbnail_url;
      if(art&&photoUrl){
        const img=document.createElement("img");
        img.className="featured-course-photo"; img.alt=(course.title||"Featured course")+" course";
        img.src=base+photoUrl; img.loading="lazy";
        img.addEventListener("error",()=>{if(course.thumbnail_url&&img.src!==base+course.thumbnail_url){img.src=base+course.thumbnail_url;}else{img.remove();}});
        art.replaceChildren(img);
      }
      featured.hidden=false;
    }
    if(host)host.innerHTML=courses.length?courses.map(c=>'<article class="learning-card"><span class="course-tag">PUBLISHED COURSE</span><h3>'+escapeHTML(c.title||"Course")+'</h3><p>'+escapeHTML(c.description||"Explore this course from SARASLabs Academy.")+'</p><div class="topic-list"><span>'+Number(c.lesson_count||0)+' lessons</span><span>₹'+Number(c.price||499).toLocaleString("en-IN",{minimumFractionDigits:2})+'</span></div><a href="student-login.html">Login / Enrol <svg class="course-link-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10 5l5 5-5 5"/></svg></a></article>').join(""):'<p class="muted">New courses are coming soon. Please check back shortly.</p>';
  }catch(error){
    if(host)host.innerHTML='<p class="muted">Published courses could not be loaded right now. Please try again shortly.</p>';
  }
})();
