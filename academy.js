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
function startAdVideo(video){
  video.autoplay=true;video.loop=true;video.muted=false;video.playsInline=true;video.controls=true;video.preload="auto";
  const attempt=video.play();
  if(attempt&&typeof attempt.catch==="function")attempt.catch(()=>{video.muted=true;video.play().catch(()=>{});});
  video.addEventListener("click",()=>{video.muted=false;video.play().catch(()=>{});});
}
(async()=>{
  const host=document.getElementById("publishedCourses");
  const featured=document.getElementById("featuredCourseSection");
  const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  try{
    const base=(window.SARAS_ACADEMY_API_BASE||"https://saraslabs-academy-api-sg.onrender.com").replace(/\/$/,"");
    // Render Free services can sleep. Retry the wake-up request before showing an error.
    let response=null,lastError=null;
    for(let attempt=0;attempt<5;attempt++){
      try{
        response=await fetch(base+"/courses",{cache:"no-store",signal:AbortSignal.timeout(25000)});
        if(response.ok)break;
        if(![502,503,504].includes(response.status))throw new Error("Courses unavailable (HTTP "+response.status+")");
        lastError=new Error("Academy API is waking up (HTTP "+response.status+")");
      }catch(error){lastError=error;}
      if(attempt<4)await new Promise(resolve=>setTimeout(resolve,Math.min(3000*(attempt+1),10000)));
    }
    if(!response||!response.ok)throw lastError||new Error("Academy API unavailable");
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
      const mediaUrl=course.ad_media_url||course.thumbnail_url;
      if(art&&mediaUrl){
        const isVideo=course.ad_media_type==="video" && !!course.ad_media_url;
        const media=document.createElement(isVideo?"video":"img");
        media.className="featured-course-photo";
        if(isVideo){startAdVideo(media);}
        else {media.alt=(course.title||"Featured course")+" course";media.loading="eager";}
        media.src=base+mediaUrl;
        media.addEventListener("error",()=>{
          if(course.thumbnail_url&&media.src!==new URL(course.thumbnail_url,base).href){
            const fallback=document.createElement("img");
            fallback.className="featured-course-photo";fallback.alt=(course.title||"Featured course")+" course";fallback.src=base+course.thumbnail_url;
            fallback.addEventListener("error",()=>fallback.remove());
            media.replaceWith(fallback);
          }else{media.remove();}
        },{once:true});
        art.replaceChildren(media);
      }
      featured.hidden=false;
    }
    if(host)host.innerHTML=courses.length?courses.map(c=>'<article class="learning-card"><span class="course-tag">PUBLISHED COURSE</span><h3>'+escapeHTML(c.title||"Course")+'</h3><p>'+escapeHTML(c.description||"Explore this course from SARASLabs Academy.")+'</p><div class="topic-list"><span>'+Number(c.lesson_count||0)+' lessons</span><span>₹'+Number(c.price||499).toLocaleString("en-IN",{minimumFractionDigits:2})+'</span></div><a href="student-login.html">Login / Enrol <svg class="course-link-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10 5l5 5-5 5"/></svg></a></article>').join(""):'<p class="muted">New courses are coming soon. Please check back shortly.</p>';
  }catch(error){
    if(host)host.innerHTML='<p class="muted">Published courses could not be loaded right now. Please try again shortly.</p>';
  }
})();
