/* Utilidades: formato de textos, números y monedas */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(n||0).toLocaleString('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0});
const fmtG=fmt;
const num=v=>parseFloat(String(v).replace(',','.'))||0;
const rd=n=>Math.round(n*100)/100;
const uid=()=>Math.random().toString(36).slice(2,8);
const MES=new Date().toISOString().slice(0,7);