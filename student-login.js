(() => {
"use strict";
const API_BASE=(window.SARAS_ACADEMY_API_BASE||"https://saraslabs-academy-api-sg.onrender.com").replace(/\/$/,"");
const KEY="saras_academy_student_token";
const $=s=>document.querySelector(s);
const status=$("#studentMsg");
const msg=(value,type="info")=>{status.textContent=value;status.dataset.state=type;status.setAttribute("role","status");status.setAttribute("aria-live","polite");};
async function api(path,opts={}){
 let response;
 try{response=await fetch(API_BASE+path,{...opts,headers:{"Accept":"application/json",...(opts.headers||{})}});}
 catch(error){throw Error("Academy server se connection nahi ho paaya. Internet check karke 30–60 seconds baad dobara try karein.");}
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.detail||data.message||("Request failed ("+response.status+")."));
 return data;
}
function setBusy(form,busy,label){
 const button=form.querySelector('button[type="submit"],button:not([type])');
 if(!button)return;
 if(busy){button.dataset.originalText=button.textContent;button.disabled=true;button.setAttribute("aria-busy","true");button.textContent=label;}
 else{button.disabled=false;button.removeAttribute("aria-busy");button.textContent=button.dataset.originalText||button.textContent;delete button.dataset.originalText;}
}
async function submit(form,label,work){
 if(form.dataset.busy==="1")return;
 form.dataset.busy="1";setBusy(form,true,label);msg(label+" Please wait…");
 try{await work();}
 catch(error){msg(error.message||"Something went wrong. Please try again.","error");}
 finally{form.dataset.busy="0";setBusy(form,false);}
}
$("#registerForm").addEventListener("submit",e=>{e.preventDefault();submit(e.currentTarget,"Creating account…",async()=>{const data=Object.fromEntries(new FormData(e.currentTarget));const result=await api("/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});$("#otpForm [name=email]").value=data.email;msg(result.message||"Account details saved. Now request your email OTP.","success");});});
$("#sendOtp").addEventListener("click",async e=>{
 const button=e.currentTarget;if(button.disabled)return;
 const email=$("#otpForm [name=email]").value.trim();if(!email){msg("Enter your registered email first.","error");return;}
 button.disabled=true;const old=button.textContent;button.textContent="Sending OTP…";msg("Sending OTP… Please wait.");
 try{const result=await api("/auth/request-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});msg(result.message||"OTP sent. Please check your email.","success");}
 catch(error){msg(error.message,"error");}
 finally{button.disabled=false;button.textContent=old;}
});
$("#otpForm").addEventListener("submit",e=>{e.preventDefault();submit(e.currentTarget,"Verifying OTP…",async()=>{const result=await api("/auth/verify-otp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});if(result.access_token){msg("Verification successful. Opening your dashboard…","success");sessionStorage.setItem(KEY,result.access_token);location.replace("student-dashboard.html");}else msg(result.message||"Email verified. Please log in.","success");});});
$("#loginForm").addEventListener("submit",e=>{e.preventDefault();submit(e.currentTarget,"Logging in…",async()=>{const result=await api("/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});msg("Login successful. Opening your dashboard…","success");sessionStorage.setItem(KEY,result.access_token);location.replace("student-dashboard.html");});});
})();