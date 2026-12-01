/* BudgetOS Jarvis Knowledge Bridge v1
 * Local-first import/export for Gemini-authored memory, project and voice JSON.
 * This does not fine-tune Gemma or claim automatic Google Drive writes.
 */
(()=>{'use strict';
const KEY='budgetos-jarvis-knowledge-v1';
const defaults=()=>({schema_version:1,updated_at:null,memory:null,project:null,voice:null,profile:null,history:[]});
const read=()=>{try{return {...defaults(),...(JSON.parse(localStorage.getItem(KEY)||'{}'))}}catch(_){return defaults()}};
let state=read();
const save=()=>{state.updated_at=new Date().toISOString();localStorage.setItem(KEY,JSON.stringify(state));};
const parse=(text,type)=>{
 const v=JSON.parse(text);if(!v||typeof v!=='object'||Array.isArray(v))throw Error('The selected file must contain a JSON object.');
 const checks={
  memory:()=>v.memory_type==='budgetos_jarvis_memory'&&Array.isArray(v.preferences)&&Array.isArray(v.decisions),
  project:()=>v.project_name==='BudgetOS'&&Array.isArray(v.features)&&Array.isArray(v.development_tasks),
  voice:()=>v.profile_type==='jarvis_personal_voice_profile'&&Array.isArray(v.custom_vocabulary)&&Array.isArray(v.speech_recognition_corrections),
  profile:()=>v&&typeof v==='object'&&!Array.isArray(v)
 };
 if(!checks[type]||!checks[type]())throw Error('This JSON does not match the expected '+type+' file structure.');
 return v;
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{if(typeof window.toast==='function')window.toast(m);else if(typeof window.showToast==='function')window.showToast(m);else console.info('[Jarvis]',m)};
function download(name,obj){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
function items(v){if(!v)return[];return Object.entries(v).flatMap(([k,x])=>Array.isArray(x)?x.map(y=>typeof y==='string'?y:JSON.stringify(y)):[])}
function knowledgeText(){return [...items(state.memory),...items(state.project),...items(state.voice)].join('\n')}
function relevant(q){const words=String(q||'').toLowerCase().split(/[^a-z0-9\u0B80-\u0BFF]+/).filter(x=>x.length>2);const lines=knowledgeText().split('\n').filter(Boolean);return lines.map(t=>({t,s:words.filter(w=>t.toLowerCase().includes(w)).length})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,4).map(x=>x.t)}
function addPanel(){
 const host=document.getElementById('jarvis');if(!host||document.getElementById('jarvisKnowledgePanel'))return;
 const panel=document.createElement('details');panel.id='jarvisKnowledgePanel';panel.className='card';panel.style.marginTop='12px';
 panel.innerHTML='<summary style="cursor:pointer;font-size:12px;font-weight:700">Jarvis Knowledge · Import Gemini files</summary><p style="font-size:10px;opacity:.75">Import the canonical JSON files created by Gemini. Files remain on this device until you export or synchronise them.</p><div style="display:grid;gap:8px"><label style="font-size:11px">Personal memory JSON <input data-knowledge-file="memory" type="file" accept=".json,application/json"></label><label style="font-size:11px">BudgetOS project JSON <input data-knowledge-file="project" type="file" accept=".json,application/json"></label><label style="font-size:11px">Personal voice profile JSON <input data-knowledge-file="voice" type="file" accept=".json,application/json"></label><label style="font-size:11px">Jarvis profile JSON <input data-knowledge-file="profile" type="file" accept=".json,application/json"></label><button type="button" id="jarvisKnowledgeExport" class="secondary">Export Jarvis knowledge bundle</button><small id="jarvisKnowledgeStatus" aria-live="polite"></small></div>';
 const chat=host.querySelector('#chatLog');(chat||host).after(panel);
 panel.querySelectorAll('[data-knowledge-file]').forEach(input=>input.addEventListener('change',async()=>{
  const f=input.files?.[0];if(!f)return;const type=input.dataset.knowledgeFile;
  try{const v=parse(await f.text(),type);state[type]=v;save();panel.querySelector('#jarvisKnowledgeStatus').textContent=type+' imported and validated locally.';toast(type+' knowledge imported.')}
  catch(e){panel.querySelector('#jarvisKnowledgeStatus').textContent='Import failed: '+e.message;toast('Could not import '+type+' JSON.')}
  input.value='';
 }));
 panel.querySelector('#jarvisKnowledgeExport').addEventListener('click',()=>{save();download('budgetos-jarvis-knowledge-bundle.json',state)});
 const status=panel.querySelector('#jarvisKnowledgeStatus');
 status.textContent=['memory','project','voice','profile'].filter(k=>state[k]).join(', ')+' loaded locally.'||'No Gemini knowledge files imported yet.';
}
function integrateReply(){
 if(typeof window.jarvisReply==='function'&&!window.jarvisReply.__knowledgeBridge){
  const original=window.jarvisReply;
  const wrapped=function(q){const base=original.call(this,q),hits=relevant(q);return hits.length?base+'\n\nFrom your imported Jarvis knowledge: '+hits.join(' · '):base};
  wrapped.__knowledgeBridge=true;window.jarvisReply=wrapped;
 }
}
function init(){addPanel();integrateReply();if(!document.getElementById('jarvisKnowledgeStyles')){const s=document.createElement('style');s.id='jarvisKnowledgeStyles';s.textContent='#jarvisKnowledgePanel{font-size:12px}#jarvisKnowledgePanel input{display:block;width:100%;margin-top:5px;font-size:11px}#jarvisKnowledgePanel summary{padding:3px 0}';document.head.appendChild(s)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.BudgetOSJarvisKnowledge={get:()=>structuredClone(state),search:relevant,importFile:async(type,file)=>{const v=parse(await file.text(),type);state[type]=v;save();return true},export:()=>download('budgetos-jarvis-knowledge-bundle.json',state)};
})();