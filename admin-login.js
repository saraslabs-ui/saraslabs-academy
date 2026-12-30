(() => {
"use strict";
const API=window.SARAS_ACADEMY_API_BASE||"http://127.0.0.1:8000";
const KEY="saras_academy_admin_token";
const form=document.querySelector("#adminLogin"), msg=document.querySelector("#adminMsg"), button=document.querySelector("#loginButton");
form.addEventListener("submit",async e=>{
 e.preventDefault(); button.disabled=true; button.textContent="Signing in…"; msg.textContent="";
 try{
  const credentials=Object.fromEntries(new FormData(form).entries());
  const r=await fetch(API+"/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(credentials)});
  const d=await r.json().catch(()=>({}));
  if(!r.ok) throw Error(d.detail||d.message||"Sign in failed.");
  if(!d.access_token) throw Error("Login response did not contain an access token.");
  sessionStorage.setItem(KEY,d.access_token); location.replace("admin-dashboard.html");
 }catch(err){msg.textContent=err.message;msg.dataset.kind="error";}
 finally{button.disabled=false;button.textContent="Sign in securely";}
});
})();