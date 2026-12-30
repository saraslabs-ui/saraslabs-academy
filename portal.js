// API URL is shared with admin.html through academy-config.js.
const API_BASE = window.SARAS_ACADEMY_API_BASE || "https://YOUR-ACADEMY-API-URL";
const $ = s => document.querySelector(s);
const studentTokenKey = "saras_academy_student_token";
const token = () => sessionStorage.getItem(studentTokenKey);
const headers = () => ({Authorization:`Bearer ${token()}`});
async function api(path, opts = {}) {
  if (API_BASE.includes("YOUR-ACADEMY")) throw Error("Academy API is not configured. After backend deployment, set localStorage key academy_api to the API URL.");
  let response;
  try { response = await fetch(API_BASE + path, opts); }
  catch { throw Error(`Cannot connect to Academy API at ${API_BASE}.`); }
  let data = {}; try { data = await response.json(); } catch {}
  if (!response.ok) throw Error(data.detail || data.message || `Request failed (${response.status}).`);
  return data;
}
function msg(id, text) { $(id).textContent = text; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

async function loadCatalog() {
  try {
    const courses = await api("/courses");
    $("#catalogList").innerHTML = courses.length ? courses.map(c =>
      `<article class="course"><h3>${esc(c.title)}</h3><p>${esc(c.description || "Self-paced course with lessons.")}</p><span class="price">&#8377;umber(c.price).toLocaleString("en-IN")}</span><p>${c.lesson_count} video lessons</p><button type="button" onclick="buyCourse(${c.id})">Buy course &middot; &#8377;umber(c.price).toLocaleString("en-IN")}</button></article>`
    ).join("") : '<p class="muted">Courses will appear here soon.</p>';
  } catch (e) { $("#catalogList").innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
}
let otpCooldownTimer = null;
let otpCooldownUntil = 0;

function startOtpCooldown(seconds = 60) {
  const button = $("#sendOtp");
  otpCooldownUntil = Date.now() + seconds * 1000;
  button.disabled = true;
  clearInterval(otpCooldownTimer);

  const tick = () => {
    const left = Math.max(0, Math.ceil((otpCooldownUntil - Date.now()) / 1000));
    if (left <= 0) {
      clearInterval(otpCooldownTimer);
      button.disabled = false;
      button.textContent = "Resend OTP";
      return;
    }
    button.textContent = `Resend OTP (${left}s)`;
  };

  tick();
  otpCooldownTimer = setInterval(tick, 1000);
}

$("#registerForm").onsubmit = async e => {
  e.preventDefault();
  const form = e.target;
  const button = form.querySelector('button[type="submit"],button:not([type])');
  const oldText = button?.textContent;
  if (button) { button.disabled = true; button.textContent = "Submitting..."; }

  try {
    const d = Object.fromEntries(new FormData(form));
    const result = await api("/auth/register", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(d)
    });
    $("#otpForm [name=email]").value = d.email.trim();
    msg("#studentMsg", result.message || "Registration details saved. Now request your email OTP.");
    $("#sendOtp").focus();
  } catch (x) {
    msg("#studentMsg", x.message);
  } finally {
    if (button) { button.disabled = false; button.textContent = oldText || "Create account"; }
  }
};

$("#sendOtp").onclick = async () => {
  const button = $("#sendOtp");
  const email = $("#otpForm [name=email]").value.trim();
  if (!email) {
    msg("#studentMsg", "Enter your registered email address first.");
    return;
  }
  if (Date.now() < otpCooldownUntil) return;

  button.disabled = true;
  button.textContent = "Sending OTP...";
  try {
    const result = await api("/auth/request-otp", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({email})
    });
    msg("#studentMsg", result.message || "OTP sent. Check your inbox and spam folder.");
    startOtpCooldown(60);
  } catch (x) {
    msg("#studentMsg", x.message);
    button.disabled = false;
    button.textContent = "Send OTP";
  }
};

$("#otpForm").onsubmit = async e => {
  e.preventDefault();
  const button = e.target.querySelector('button[type="submit"],button:not([type])');
  if (button) { button.disabled = true; button.textContent = "Verifying..."; }

  try {
    const data = Object.fromEntries(new FormData(e.target));
    const result = await api("/auth/verify-otp", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(data)
    });

    if (!result.access_token) {
      msg("#studentMsg", result.message || "Email verified. Please log in.");
      return;
    }

    sessionStorage.setItem(studentTokenKey, result.access_token);
    const loaded = await loadStudent();
    if (loaded) {
      msg("#studentMsg", `Email verified. Welcome to SARASLabs Academy, ${result.name || "student"}!`);
    }
  } catch (x) {
    msg("#studentMsg", x.message);
  } finally {
    if (button) { button.disabled = false; button.textContent = "Verify OTP"; }
  }
};

$("#loginForm").onsubmit = async e => {
  e.preventDefault();
  try {
    const d = await api("/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});
    sessionStorage.setItem(studentTokenKey,d.access_token);
    const loaded = await loadStudent();
    if (loaded) msg("#studentMsg",`Welcome back, ${d.name || "student"}!`);
  } catch (x) { msg("#studentMsg",x.message); }
};
async function loadStudent() {
  if (!token()) return false;
  $("#studentArea").hidden = false;
  try {
    const [courses,lives] = await Promise.all([
      api("/student/courses",{headers:headers()}),
      api("/student/live-classes",{headers:headers()})
    ]);
    $("#myCourses").innerHTML = courses.map(c => `<div class="item"><strong>${esc(c.title)}</strong>
      ${(c.resources || []).map(r => `<p>&#128206; ${esc(r.title)} &middot; ${
        r.download_url.startsWith("/resources/")
          ? `<button type="button" onclick="downloadResource(${r.id},'${esc(r.title).replace(/'/g,"&#39;")}')">Download / open</button>`
          : `<a target="_blank" rel="noopener" href="${esc(r.download_url)}">Open resource</a>`
      }</p>`).join("")}
      ${(c.lessons || []).map(l => `<p><button type="button" onclick="playLesson(${l.id},'${esc(l.title).replace(/'/g,"&#39;")}')">Play: ${esc(l.title)}</button></p>`).join("")}
      </div>`).join("") || '<p class="muted">No courses unlocked yet.</p>';
    $("#myLives").innerHTML = lives.map(l => `<div class="item"><strong>${esc(l.title)}</strong> &middot; ${esc(l.starts_at)} <a target="_blank" rel="noopener" href="${esc(l.meeting_url)}">Join class</a></div>`).join("") || '<p class="muted">No upcoming live classes.</p>';
  } catch (e) {
    sessionStorage.removeItem(studentTokenKey);
    $("#studentArea").hidden = true;
    msg("#studentMsg", e.message);
    return false;
  }
  return true;
}
$("#studentLogout").onclick = () => { sessionStorage.removeItem(studentTokenKey); $("#studentArea").hidden = true; msg("#studentMsg","You have been logged out."); };
window.downloadResource = async (id,title) => {
  try {
    const r = await fetch(API_BASE + `/resources/${id}`,{headers:headers()});
    if (!r.ok) throw Error("Resource access denied. Please log in and check course enrollment.");
    const blob = await r.blob(), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = title || `resource-${id}`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url),30000);
  } catch (e) { alert(e.message); }
};
window.playLesson = async (id,title) => {
  const w = window.open("about:blank","_blank");
  if (!w) { alert("Allow pop-ups to play the lesson."); return; }
  try {
    const r = await fetch(API_BASE + `/media/video/${id}`,{headers:headers()});
    if (!r.ok) throw Error("Video access denied. Please log in and check course purchase.");
    const blob = await r.blob(), url = URL.createObjectURL(blob);
    w.document.title = title; w.document.body.style = "margin:0;background:#000";
    const video = w.document.createElement("video");
    video.controls = true; video.autoplay = true; video.src = url; video.style = "width:100vw;height:100vh";
    w.document.body.appendChild(video);
    w.addEventListener("beforeunload",() => URL.revokeObjectURL(url),{once:true});
  } catch (e) { w.close(); alert(e.message); }
};
window.buyCourse = async id => {
  if (!token()) { $("#student").scrollIntoView({behavior:"smooth"}); msg("#studentMsg","Please log in before purchasing a course."); return; }
  try {
    const order = await api("/payments/create-order",{method:"POST",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify({course_id:id})});
    if (order.already_enrolled) { await loadStudent(); msg("#studentMsg","You are already enrolled in this course."); return; }
    if (!window.Razorpay) {
      const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => startCheckout(order); script.onerror = () => alert("Could not load payment checkout.");
      document.head.appendChild(script);
    } else startCheckout(order);
  } catch (e) { alert(e.message); }
};
function startCheckout(o) {
  const checkout = new Razorpay({
    key:o.key_id,amount:o.amount,currency:o.currency,name:"SARASLabs Academy",
    description:o.course_title,order_id:o.order_id,
    handler:async response => {
      try {
        await api("/payments/verify",{method:"POST",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify({...response,course_id:o.course_id})});
        alert("Payment verified. Course unlocked!"); await loadStudent();
      } catch (e) { alert(e.message); }
    },
    theme:{color:"#8b9cff"}
  });
  checkout.on("payment.failed", response => alert(response.error?.description || "Payment failed. Please retry."));
  checkout.open();
}
loadCatalog();
loadStudent();

