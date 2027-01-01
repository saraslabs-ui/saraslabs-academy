(() => {
"use strict";
const API_BASE = window.SARAS_ACADEMY_API_BASE || "http://127.0.0.1:8000";
const TOKEN_KEY = "saras_academy_admin_token";
const $ = (selector) => document.querySelector(selector);
const adminArea = $("#adminArea");
let busy = false;

function message(text, kind = "info") {
  const el = $("#adminMsg");
  el.textContent = text || "";
  el.dataset.kind = kind;
}
let workspaceMessageTimer=null;
function workspaceMessage(text) {
  const box=$("#workspaceMsg"),label=box.querySelector(".workspace-message-text");
  label.textContent=text||"";
  box.hidden=!text;
  clearTimeout(workspaceMessageTimer);
  if(text)workspaceMessageTimer=setTimeout(()=>{box.hidden=true;label.textContent="";},20000);
}
$("#workspaceMsg .message-close").addEventListener("click",()=>{
  clearTimeout(workspaceMessageTimer);
  $("#workspaceMsg").hidden=true;
  $("#workspaceMsg .workspace-message-text").textContent="";
});
function uploadWithProgress(path,form,progressId){
  const panel=$(progressId);
  return new Promise((resolve,reject)=>{
    const bar=panel.querySelector("progress"),percent=panel.querySelector("strong");
    panel.hidden=false;bar.value=0;percent.textContent="0%";
    const xhr=new XMLHttpRequest();
    xhr.open("POST",API_BASE+path);
    xhr.setRequestHeader("Authorization",`Bearer ${token()}`);
    xhr.upload.addEventListener("progress",event=>{
      if(event.lengthComputable){
        const value=Math.min(100,Math.round(event.loaded/event.total*100));
        bar.value=value;percent.textContent=value+"%";
        panel.querySelector(".upload-progress-head span").textContent=value===100?"Processing upload…":"Uploading…";
      }
    });
    xhr.addEventListener("load",()=>{
      let data={};try{data=JSON.parse(xhr.responseText);}catch{}
      if(xhr.status>=200&&xhr.status<300)resolve(data);
      else{
        if(xhr.status===401)logout("Your admin session has expired. Please sign in again.");
        reject(new Error(data.detail||data.message||`Upload failed (${xhr.status}).`));
      }
    });
    xhr.addEventListener("error",()=>reject(new Error("Upload failed. Check your internet connection and try again.")));
    xhr.addEventListener("timeout",()=>reject(new Error("Upload timed out. Please try again.")));
    xhr.timeout=0;
    xhr.addEventListener("loadend",()=>{if(xhr.status===0){panel.hidden=true;}});
    xhr.send(formData(form));
  }).finally(()=>{panel.hidden=true;});
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function token() { return sessionStorage.getItem(TOKEN_KEY); }
function authHeaders(extra = {}) {
  return {...extra, Authorization: `Bearer ${token()}`};
}
async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(API_BASE + path, options);
  } catch {
    throw new Error(`Cannot connect to Academy API at ${API_BASE}. Start the backend server and try again.`);
  }
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    if (response.status === 401) logout("Your admin session has expired. Please sign in again.");
    throw new Error(data.detail || data.message || `Request failed (${response.status}).`);
  }
  return data;
}
function formData(form) { return new FormData(form); }
function setBusy(button, value, label) {
  if (!button) return;
  button.disabled = value;
  if (value) { button.dataset.original = button.textContent; button.textContent = label || "Please wait…"; }
  else if (button.dataset.original) { button.textContent = button.dataset.original; delete button.dataset.original; }
}
function showWorkspace() { adminArea.hidden = false; }
function logout(text = "You have been logged out.") {
  sessionStorage.removeItem(TOKEN_KEY);
  adminArea.hidden = true;
  location.replace("admin-login.html");
}
function fillCourseSelects(courses) {
  const html = courses.length
    ? '<option value="">Select a course</option>' + courses.map(c => `<option value="${c.id}">${escapeHtml(c.title)}</option>`).join("")
    : '<option value="">No courses available</option>';
  ["#courseSelect","#priceCourse","#resourceCourse","#liveCourseSelect","#adMediaCourse"].forEach(id => { $(id).innerHTML = html; });
}
function renderCourses(courses) {
  const host = $("#adminCourses");
  if (!courses.length) { host.innerHTML = '<p class="empty">No courses created yet. Use “Create a course” to begin.</p>'; return; }
  host.innerHTML = courses.map(c => {
    const count = Array.isArray(c.lessons) ? c.lessons.length : (c.lesson_count || 0);
    return `<article class="record"><strong>${escapeHtml(c.title)}</strong>
      <div class="record-meta">₹${Number(c.price || 0).toLocaleString("en-IN")} · ${count} lesson(s) · ${c.published ? "Published" : "Draft"} · ${c.expires_on ? "Expires "+escapeHtml(c.expires_on)+(c.expired?" · EXPIRED":"") : (c.expires_at ? "Expires "+escapeHtml(new Date(c.expires_at.endsWith("Z")?c.expires_at:c.expires_at+"Z").toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}))+(c.expired?" · EXPIRED":"") : "No expiry")}</div>
      <div class="record-actions">
        <button type="button" class="soft" data-action="expiry" data-id="${c.id}" data-expiry="${escapeHtml(c.expires_on||(c.expires_at?c.expires_at.slice(0,10):""))}">${c.expires_on ? "Change expiry" : "Set expiry"}</button>
        <button type="button" data-action="publish" data-id="${c.id}">${c.published ? "Republish" : "Publish"}</button>
        <button type="button" class="soft" data-action="resources" data-id="${c.id}">View resources</button>
        ${c.ad_media_url?`<button type="button" class="soft" data-action="remove-ad-media" data-id="${c.id}">Remove ad media</button>`:'<span class="record-meta">No ad media</span>'}
        <button type="button" class="soft" data-action="delete-course" data-id="${c.id}">Delete</button>
      </div><div id="resources-${c.id}"></div></article>`;
  }).join("");
}
function renderLives(lives) {
  $("#adminLives").innerHTML = lives.length ? lives.map(l => `<article class="record"><strong>${escapeHtml(l.title)}</strong><div class="record-meta">${escapeHtml(l.course_title || "Course")} · ${escapeHtml(new Date(l.starts_at).toLocaleString("en-IN"))}</div><div class="record-actions"><a class="public-link" href="${escapeHtml(l.meeting_url)}" target="_blank" rel="noopener">Meeting link ↗</a></div></article>`).join("") : '<p class="empty">No live classes scheduled yet.</p>';
}
function renderPayments(payments) {
  const host=$("#adminPayments");
  if(!host) return;
  if(!payments.length) {
    host.innerHTML='<tr><td colspan="7">No verified course payments found.</td></tr>';
    return;
  }
  host.innerHTML=payments.map(p=>{
    const amount=p.amount_paise==null?"—":"₹"+(Number(p.amount_paise)/100).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
    const timestamp=Number(p.paid_at);
    const paidAt=Number.isFinite(timestamp)&&timestamp>1000000000
      ?new Date(timestamp*1000).toLocaleString("en-IN")
      :escapeHtml(p.paid_at||"—");
    return '<tr><td>'+escapeHtml(p.student_name)+'<small>'+escapeHtml(p.email||p.mobile||"")+'</small></td><td>'+escapeHtml(p.course_title)+'</td><td>'+amount+'</td><td>'+escapeHtml(String(p.method||"—").toUpperCase())+'</td><td>'+escapeHtml(p.payment_id||"—")+'</td><td>'+escapeHtml(p.status||"Unknown")+'</td><td>'+paidAt+'</td></tr>';
  }).join("");
}
async function loadPaymentHistory() {
  const host=$("#adminPayments");
  if(!host) return;
  host.innerHTML='<tr><td colspan="7">Loading payment records…</td></tr>';
  try { renderPayments(await api("/admin/payments",{headers:authHeaders()})); }
  catch(error) { host.innerHTML='<tr><td colspan="7">'+escapeHtml(error.message)+'</td></tr>'; }
}
function updatePromoCourseSelection(){
 const select=$("#promoCourseIds"),options=$("#promoCourseOptions"),summary=$("#promoCourseSummary"),host=$("#promoCourseSelected");if(!select||!options||!summary||!host)return;
 const chosen=Array.from(select.selectedOptions);summary.textContent=chosen.length?`${chosen.length} course${chosen.length===1?"":"s"} selected · click to edit`:"Select applicable courses";
 host.innerHTML=chosen.length?chosen.map(o=>`<span class="promo-selected-chip">${escapeHtml(o.textContent)} <button type="button" data-remove-promo-course="${o.value}" aria-label="Remove selected course">×</button></span>`).join(""):'<span class="promo-selection-empty">No courses selected yet.</span>';
 options.querySelectorAll('input[type="checkbox"]').forEach(b=>b.checked=chosen.some(o=>o.value===b.value));
}
function populatePromoCoursePicker(courses){
 const select=$("#promoCourseIds"),options=$("#promoCourseOptions");if(!select||!options)return;
 const selected=new Set(Array.from(select.selectedOptions).map(o=>o.value));
 select.innerHTML=courses.map(c=>`<option value="${c.id}">${escapeHtml(c.title)}</option>`).join("");
 Array.from(select.options).forEach(o=>o.selected=selected.has(o.value));
 options.innerHTML=courses.length?courses.map(c=>`<label class="promo-course-option"><input type="checkbox" value="${c.id}" ${selected.has(String(c.id))?"checked":""}><span>${escapeHtml(c.title)}</span></label>`).join(""):'<p class="empty">No courses available. Create a course first.</p>';
 updatePromoCourseSelection();
}
$("#promoCourseOptions")?.addEventListener("change",e=>{const b=e.target.closest('input[type="checkbox"]');if(!b)return;const o=Array.from($("#promoCourseIds").options).find(x=>x.value===b.value);if(o)o.selected=b.checked;updatePromoCourseSelection();});
$("#promoCourseSearch")?.addEventListener("input",e=>{const q=e.target.value.trim().toLowerCase();$("#promoCourseOptions")?.querySelectorAll(".promo-course-option").forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q));});
$("#promoCourseSelected")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-promo-course]");if(!b)return;const o=Array.from($("#promoCourseIds").options).find(x=>x.value===b.dataset.removePromoCourse);if(o)o.selected=false;updatePromoCourseSelection();});
function promoRecordMarkup(p){
 const discount=p.discount_type==="percent"?`${p.discount_value}% off`:`₹${Number(p.discount_value).toLocaleString("en-IN")} off`;
 const expiry=p.expires_at?new Date(p.expires_at*1000).toLocaleDateString("en-IN"):"No expiry",limit=p.usage_limit==null?"Unlimited":`${p.used_count||0}/${p.usage_limit} used`;
 const courses=(p.allowed_course_ids||[]).map(id=>{const c=(window.adminCourseCache||[]).find(x=>Number(x.id)===Number(id));return c?c.title:`Course #${id}`;}).join(", ");
 return `<article class="record"><strong>${escapeHtml(p.code)}</strong><div class="record-meta">${discount} · ${expiry} · ${limit} · ${p.active?"Active":"Disabled"}</div><div class="record-meta">Applicable courses: ${escapeHtml(courses||"None")}</div><div class="record-actions"><button type="button" class="soft" data-promo-toggle="${p.id}" data-active="${p.active?"true":"false"}">${p.active?"Disable":"Enable"}</button></div></article>`;
}
async function loadPromoCodes(){
 const host=$("#adminPromoCodes");if(!host)return;
 try{const rows=await api("/admin/promo-codes",{headers:authHeaders()});host.innerHTML=rows.length?rows.map(promoRecordMarkup).join(""):'<p class="empty">No promo codes created yet.</p>';}
 catch(error){host.innerHTML=`<p class="empty">${escapeHtml(error.message)}</p>`;}
}
async function loadDashboard() {
  const [courses, lives, overview, students] = await Promise.all([
    api("/admin/courses", {headers:authHeaders()}),
    api("/admin/live-classes", {headers:authHeaders()}),
    api("/admin/overview", {headers:authHeaders()}),
    api("/admin/students", {headers:authHeaders()})
  ]);
  window.adminCourseCache=courses;
  populatePromoCoursePicker(courses);
  // Load the promo list on dashboard startup; the placeholder otherwise remains visible.
  void loadPromoCodes();
  fillCourseSelects(courses);
  renderCourses(courses);
  renderLives(lives);
  const counts = overview.counts || {};
  $("#statStudents").textContent = counts.students ?? students.length;
  $("#statCourses").textContent = counts.courses ?? courses.length;
  $("#statLessons").textContent = counts.lessons ?? courses.reduce((n,c) => n + (Array.isArray(c.lessons) ? c.lessons.length : (c.lesson_count || 0)), 0);
  $("#statLives").textContent = counts.live_classes ?? lives.length;
  $("#statEnrollments").textContent = counts.enrollments ?? (overview.recent_enrollments || []).length;
  const studentRows = students || [];
  $("#adminStudents").innerHTML = studentRows.length ? studentRows.map(s =>
    `<article class="record"><strong>${escapeHtml(s.name)}</strong><div class="record-meta">${escapeHtml(s.email || "Email not added")} · ${escapeHtml(s.mobile || "")}</div><div class="record-meta">${s.verified ? "Verified" : "Not verified"} · Joined ${escapeHtml(s.joined || "—")}</div><div class="record-actions"><button type="button" class="soft" data-delete-student="${s.id}">Delete student</button></div></article>`
  ).join("") : '<p class="empty">No registered students yet.</p>';
  const rows = overview.recent_enrollments || [];
  const markup = rows.length ? rows.map(x =>
    `<tr><td>${escapeHtml(x.student_name)}</td><td>${escapeHtml(x.email || "—")}</td><td>${escapeHtml(x.course_title)}</td><td>${escapeHtml(x.payment_id || "—")}</td><td>${escapeHtml(x.created_at)}</td></tr>`
  ).join("") : '<tr><td colspan="5">No enrollments recorded yet.</td></tr>';
  const tableBody = $("#adminEnrollments");
  if (tableBody && tableBody.tagName === "TBODY") tableBody.innerHTML = markup;
  const recentList = $("#adminRecentEnrollments");
  if (recentList) recentList.innerHTML = rows.length ? rows.map(x =>
    `<article class="record"><strong>${escapeHtml(x.student_name)}</strong><div class="record-meta">${escapeHtml(x.email || "—")} · ${escapeHtml(x.course_title)}</div><div class="record-meta">${escapeHtml(x.payment_id || "No payment reference")} · ${escapeHtml(x.created_at)}</div></article>`
  ).join("") : '<p class="empty">No enrolments recorded yet.</p>';
  await loadPaymentHistory();
}
$("#promoForm")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.currentTarget,button=form.querySelector("button");
  const data=Object.fromEntries(new FormData(form).entries());
  data.allowed_course_ids=Array.from(form.elements.allowed_course_ids.selectedOptions).map(option=>Number(option.value));
  if(!data.allowed_course_ids.length){workspaceMessage("Select at least one applicable course.");return;}
  data.code=String(data.code||"").trim().toUpperCase();
  data.discount_value=Number(data.discount_value);
  data.expires_at=data.expires_at?Math.floor(new Date(data.expires_at+"T23:59:59").getTime()/1000):null;
  data.usage_limit=data.usage_limit?Number(data.usage_limit):null;
  setBusy(button,true,"Creating…");
  try{
    const result=await api("/admin/promo-codes",{method:"POST",headers:authHeaders({"Content-Type":"application/json"}),body:JSON.stringify(data)});
    const host=$("#adminPromoCodes"),created={id:result.promo_code?.id,code:data.code,discount_type:data.discount_type,discount_value:data.discount_value,expires_at:data.expires_at,usage_limit:data.usage_limit,used_count:0,active:true,allowed_course_ids:data.allowed_course_ids};
    if(host){const empty=host.querySelector(".empty");if(empty)host.innerHTML="";host.insertAdjacentHTML("afterbegin",promoRecordMarkup(created));}
    form.reset();populatePromoCoursePicker(window.adminCourseCache||[]);workspaceMessage(result.message||"Promo code created.");
  }
  catch(error){workspaceMessage(error.message);}
  finally{setBusy(button,false);}
});
$("#adminPromoCodes")?.addEventListener("click",async event=>{
  const button=event.target.closest("button[data-promo-toggle]");
  if(!button)return;
  const id=button.dataset.promoToggle,active=button.dataset.active!=="true";
  button.disabled=true;
  try{await api(`/admin/promo-codes/${id}`,{method:"PATCH",headers:authHeaders({"Content-Type":"application/json"}),body:JSON.stringify({active})});await loadPromoCodes();workspaceMessage("Promo code status updated.");}
  catch(error){workspaceMessage(error.message);button.disabled=false;}
});
$("#adminLogout").addEventListener("click", () => logout());
$("#refreshPayments")?.addEventListener("click", loadPaymentHistory);
$("#courseForm").addEventListener("submit", async event => {
  event.preventDefault(); const form=event.currentTarget, button=form.querySelector("button");
  setBusy(button,true,"Creating…");
  try { const result=await api("/admin/courses",{method:"POST",headers:authHeaders(),body:formData(form)}); form.reset(); await loadDashboard(); workspaceMessage(result.message || "Course draft created."); }
  catch(e){workspaceMessage(e.message);} finally{setBusy(button,false);}
});
$("#adMediaForm").addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,button=form.querySelector("button"),id=form.elements.course_id.value;
  if(!form.elements.media.files.length){workspaceMessage("Choose an advertisement image or video.");return;}
  setBusy(button,true,"Uploading…");
  try{const result=await uploadWithProgress(`/admin/courses/${id}/ad-media`,form,"#adMediaUploadProgress");form.reset();await loadDashboard();workspaceMessage(result.message||"Advertisement media uploaded.");}
  catch(e){workspaceMessage(e.message);}finally{setBusy(button,false);}
});
$("#lessonForm").addEventListener("submit", async event => {
  event.preventDefault(); const form=event.currentTarget, button=form.querySelector("button"), id=form.elements.course_id.value;
  if(!id){workspaceMessage("Select a course first.");return;} setBusy(button,true,"Uploading…");
  try{await uploadWithProgress(`/admin/courses/${id}/lessons`,form,"#lessonUploadProgress");form.reset();await loadDashboard();workspaceMessage("Video lesson uploaded.");}
  catch(e){workspaceMessage(e.message);}finally{setBusy(button,false);}
});
$("#priceForm").addEventListener("submit", async event => {
  event.preventDefault();const form=event.currentTarget,button=form.querySelector("button"),id=form.elements.course_id.value;
  setBusy(button,true,"Saving…");
  try{const price=Number(form.elements.price.value);const result=await api(`/admin/courses/${id}/price`,{method:"PATCH",headers:authHeaders({"Content-Type":"application/json"}),body:JSON.stringify({price})});await loadDashboard();workspaceMessage(`Course price updated to ₹${result.price ?? price}.`);}
  catch(e){workspaceMessage(e.message);}finally{setBusy(button,false);}
});
$("#resourceForm").addEventListener("submit", async event => {
  event.preventDefault();const form=event.currentTarget,button=form.querySelector("button"),id=form.elements.course_id.value;
  if(!form.elements.files.files.length && !form.elements.external_url.value.trim()){workspaceMessage("Choose one or more resource files or enter an HTTPS link.");return;}
  setBusy(button,true,"Adding…");
  try{await uploadWithProgress(`/admin/courses/${id}/resources`,form,"#resourceUploadProgress");form.reset();await loadDashboard();workspaceMessage("Course resource(s) added successfully.");}
  catch(e){workspaceMessage(e.message);}finally{setBusy(button,false);}
});
$("#liveForm").addEventListener("submit", async event => {
  event.preventDefault();const form=event.currentTarget,button=form.querySelector("button"),data=Object.fromEntries(formData(form).entries());
  setBusy(button,true,"Scheduling…");
  try{data.starts_at=new Date(data.starts_at).toISOString();await api("/admin/live-classes",{method:"POST",headers:authHeaders({"Content-Type":"application/json"}),body:JSON.stringify(data)});form.reset();await loadDashboard();workspaceMessage("Live class scheduled.");}
  catch(e){workspaceMessage(e.message);}finally{setBusy(button,false);}
});
$("#adminCourses").addEventListener("click", async event => {
  const button=event.target.closest("button[data-action]");if(!button)return;
  const id=button.dataset.id, action=button.dataset.action;
  try{
    if(action==="publish"){const d=await api(`/admin/courses/${id}/publish`,{method:"PATCH",headers:authHeaders()});workspaceMessage(d.message || "Course published.");await loadDashboard();}
    if(action==="expiry"){const current=button.dataset.expiry||"";const dialog=document.createElement("dialog");dialog.className="expiry-dialog";dialog.innerHTML=`<form method="dialog" class="admin-card"><h3>Course expiry date</h3><label>Select expiry date <input type="date" name="expiry_date" value="${escapeHtml(current)}"></label><p class="optional">Students can access the course through the selected date (IST). Leave empty to remove expiry.</p><div class="record-actions"><button type="button" class="soft" data-expiry-cancel>Cancel</button><button type="button" class="soft" data-expiry-clear>Remove expiry</button><button type="submit" class="primary">Save date</button></div></form>`;document.body.appendChild(dialog);const dateInput=dialog.querySelector("input[type=date]");const close=()=>{dialog.close();dialog.remove();};dialog.querySelector("[data-expiry-cancel]").onclick=close;dialog.querySelector("[data-expiry-clear]").onclick=()=>{dateInput.value="";dialog.querySelector("form").requestSubmit();};dialog.querySelector("form").addEventListener("submit",async ev=>{ev.preventDefault();const expires_on=dateInput.value||null;try{const d=await api(`/admin/courses/${id}/expiry`,{method:"PATCH",headers:authHeaders({"Content-Type":"application/json"}),body:JSON.stringify({expires_on})});close();workspaceMessage(d.message);await loadDashboard();}catch(error){workspaceMessage(error.message);}});dialog.showModal();dateInput.focus();}
    if(action==="remove-ad-media"){if(!confirm("Remove this course advertisement photo/video?"))return;const d=await api(`/admin/courses/${id}/ad-media`,{method:"DELETE",headers:authHeaders()});workspaceMessage(d.message);await loadDashboard();}
    if(action==="resources"){const rows=await api(`/admin/courses/${id}/resources`,{headers:authHeaders()});const host=$(`#resources-${id}`);host.innerHTML=rows.length?rows.map(r=>`<div class="record-meta">${escapeHtml(r.title)} · ${escapeHtml(r.resource_type)} <button type="button" class="soft" data-action="delete-resource" data-id="${r.id}">Delete</button></div>`).join(""):'<p class="empty">No resources added.</p>';}
    if(action==="delete-course" && confirm("Delete this course and its related content?")){await api(`/admin/courses/${id}`,{method:"DELETE",headers:authHeaders()});workspaceMessage("Course deleted.");await loadDashboard();}
    if(action==="delete-resource"){if(!confirm("Delete this resource?"))return;await api(`/admin/resources/${id}`,{method:"DELETE",headers:authHeaders()});workspaceMessage("Resource deleted.");await loadDashboard();}
  }catch(e){workspaceMessage(e.message);}
});
$("#exportStudents").addEventListener("click",async()=>{
 const button=$("#exportStudents");setBusy(button,true,"Preparing Excel…");
 try{const response=await fetch(API_BASE+"/admin/students/export",{headers:authHeaders()});if(!response.ok){let data={};try{data=await response.json();}catch{}throw new Error(data.detail||`Export failed (${response.status}).`);}
 const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="saraslabs-academy-students.xlsx";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);workspaceMessage("Student Excel file exported.");}
 catch(error){workspaceMessage(error.message);}finally{setBusy(button,false);}
});
$("#adminStudents").addEventListener("click",async event=>{
 const button=event.target.closest("button[data-delete-student]");if(!button)return;
 if(!confirm("Delete this student account? Only students without course or payment history can be deleted."))return;
 setBusy(button,true,"Deleting…");
 try{const result=await api(`/admin/students/${button.dataset.deleteStudent}`,{method:"DELETE",headers:authHeaders()});workspaceMessage(result.message||"Student deleted.");await loadDashboard();}
 catch(error){workspaceMessage(error.message);}finally{setBusy(button,false);}
});
// Dashboard is a separate authenticated page.
if (!token()) location.replace("admin-login.html");
else { api("/admin/session",{headers:authHeaders()}).then(()=>{showWorkspace();loadPaymentHistory();loadDashboard().catch(error=>workspaceMessage(error.message));}).catch(()=>logout("Admin authentication failed. Please sign in again.")); }
})();
