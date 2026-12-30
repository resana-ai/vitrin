(() => {
 "use strict";
 const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
 const offline=document.documentElement.dataset.offline==="true";
 const sourceViewer=/(?:\/src\/resana_core\/web\/static|\/(?:apps\/(?:web|manager)|services\/jaryan-web|masir-web)\/public)\/reference\/(?:index\.html)?$/.test(location.pathname);
 const standalone=sourceViewer||location.protocol==="file:";
 const core=offline||location.pathname.includes("/static/reference/");
 const files={
   core:["core.js",null],
   kadr:["kadr.js","kadr.tools.js"],
   niroo:["niroo.js","niroo.tools.js"],
   fori:["fori.js","fori.tools.js"],
   ahanroba:["ahanroba.js","ahanroba.tools.js"],
   moaref:["moaref.js","moaref.tools.js"],
   pazira:["pazira.js","pazira.tools.js"],
   vaght:["vaght.js","vaght.tools.js"],
   tavan:["tavan.js","tavan.tools.js"],
   sohbat:["sohbat.js","sohbat.tools.js"],
   tik:["tik.js","tik.tools.js"],
   shafaf:["shafaf.js","shafaf.tools.js"],
   tajrobe:["tajrobe.js","tajrobe.tools.js"],
   jooya:["jooya.js","jooya.tools.js"],
   separ:["separ.js","separ.tools.js"],
   masir:["masir.js","masir.tools.js"],
   jaryan:["jaryan.js","jaryan.tools.js"],
   vitrin:["vitrin.js","vitrin.tools.js"]
 };
 const products=Object.keys(files);
 const key=products.find(id=>id===q.get("product"))??"core";
 const [catalogURL,toolsURL]=core?files[key]:["catalog.js","tools.js"];
 const lang=q.get("lang")==="fa"?"fa":"en", fa=lang==="fa";
 const t=(en,faText)=>fa?faText:en;
 const local=v=>typeof v==="string"?v:v?.[lang]||v?.en||v?.fa||"";
 const title=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const number=n=>n.toLocaleString(lang);
 const root=document.documentElement;
 root.dir=t("ltr","rtl"); root.lang=lang;
 const go=(field,value)=>{const url=new URL(location.href);url.searchParams.set(field,value);if(field==="product"){url.searchParams.delete("tool");url.searchParams.delete("item")}url.hash="";return url.href};
 function make(tag,text){
   const node=document.createElement(tag); if(text!==undefined)node.textContent=text;
   return node;
 }
 function button(text,click) {
   const btn=make("button",text);btn.type="button";btn.onclick=click;return btn;
 }
 function prose(value){
   return String(value??"").trim().replace(/\r\n?/g,"\n")
     .replace(/``([^`]+)``/g,"$1")
     .replace(/([^\n])\n(?!\n|\s*(?:[-*•]|\d+[.)])\s)/g,"$1 ");
 }
 function json(v){return JSON.stringify(v,null,2)}
 function code(v){return make("pre",typeof v==="string"?v:json(v))}
 function copy(text,label,source) {
   const b=button(label,async()=>{
     try {await navigator.clipboard.writeText(typeof text==="function"?text():text);b.textContent=t("Copied","کپی شد")}
     catch {const range=document.createRange();range.selectNodeContents(source||b.parentElement);getSelection().removeAllRanges();getSelection().addRange(range);b.textContent=t("Select and copy","انتخاب و کپی کنید")}
     setTimeout(()=>b.textContent=label,1800);
   });
   return b;
 }
 const chosen=q.get("theme");
 root.dataset.theme=chosen==="light"?"light":"dark";
 if(!standalone && !offline && !["dark","light"].includes(chosen)){
   try{if(localStorage.getItem("resana.theme")==="light")root.dataset.theme="light"}catch{}
 }
 function themeLink(href){
   const link=new URL(href,location.href);
   link.searchParams.set("theme",root.dataset.theme);
   return link.href;
 }
 function describeTheme(){
   const next=root.dataset.theme==="light"?t("Use dark mode","حالت تیره"):t("Use light mode","حالت روشن");
   $("theme").ariaLabel=$("theme").title=next;
 }
 describeTheme();
 $("theme").onclick=()=>{
   root.dataset.theme=root.dataset.theme==="light"?"dark":"light";
   describeTheme();
   if(!standalone && !offline)try{localStorage.setItem("resana.theme",root.dataset.theme)}catch{}
   try{history.replaceState(null,"",themeLink(location.href))}catch{}
   $("lang").href=themeLink(go("lang",t("fa","en")));
   for(const link of document.querySelectorAll("[data-chapter]"))link.href=themeLink(link.href);
   if((standalone||offline)&&$("guide").href)$("guide").href=$("back").href=themeLink($("guide").href);
 };
 $("lang").href=themeLink(go("lang",t("fa","en")));$("lang").textContent=t("FA","EN");$("lang").ariaLabel=t("Persian","English");
 $("lang").setAttribute("aria-label",t("Switch to Persian","نمایش به انگلیسی"));
 $("lang").hreflang=t("fa","en");
 $("search").placeholder=t("Search the reference","جست‌وجوی مستندات");
 $("search").ariaLabel=$("search").placeholder;
 $("search").setAttribute("aria-keyshortcuts","/");
 $("search").setAttribute("aria-controls","list");
 $("method").ariaLabel=t("HTTP method","متد HTTP");
 $("product").ariaLabel=t("Product","محصول");
 $("modes").ariaLabel=t("Reference sections","بخش‌های مستندات");
 $("groups").ariaLabel=t("Filter results","فیلتر نتایج");
 $("back").textContent=t("Guide","راهنما");
 if(core){
   const select=$("product");select.hidden=false;
   products.forEach(id=>select.add(new Option(title(id),id,false,id===key)));
   select.onchange=()=>location.assign(themeLink(go("product",select.value)));
 }
 const talent="tajrobe jooya separ masir jaryan vitrin".split(" "), art=window.ResanaArt;
 const methods=["get","post","put","patch","delete","head","options","trace"];
 const modes={handbook:t("Feature guides","راهنمای امکانات"),api:t("API","API"),features:t("API by feature","API به تفکیک امکانات"),workflows:t("AI workflows","کارهای دستیار"),tools:t("Agent tools","ابزارهای دستیار"),events:t("Integrations","اتصال‌ها"),scopes:t("Permissions","دسترسی‌ها")};
 const hint={
  handbook:t("Choose a task to see who can use it, how to do it and how to check the result.","یک کار را انتخاب کنید تا دسترسی لازم، مراحل انجام و روش بررسی نتیجه را ببینید."),
  api:t("Choose an operation to inspect its parameters, request body and responses. The download contains the full OpenAPI schema.","برای دیدن ورودی‌ها، بدنه و پاسخ‌ها، یک مسیر را انتخاب کنید. فایل OpenAPI شامل طرح کامل داده‌هاست."),
  features:t("Features are grouped by service. Expand a group to find its API operations.","امکانات بر اساس سرویس دسته‌بندی شده‌اند. برای مشاهدهٔ مسیرهای API هر بخش را باز کنید."),
  workflows:t("Each playbook runs through Core. Install the listed products and check their tools first. Review inputs and approvals in Copilot.","هر کار داخل رسانا اجرا می‌شود. اول محصول‌های لازم را فعال کنید و ببینید ابزارهایشان وصل است. دستیار پیش از کارهای مهم از شما تأیید می‌گیرد."),
  tools:t("The tool list comes from the product registry. Availability depends on installation, a reachable MCP server, the signed-in role and approval policy.","ابزارهای ثبت‌شده در محصول. استفاده به نصب، اتصال سرور MCP، نقش شما و سیاست تأیید بستگی دارد."),
  events:t("Use the event name to connect a publisher to a consumer. A declared subscription still requires configured transport, permissions and a running worker.","نام رویداد را در فرستنده و گیرنده یکسان تنظیم کنید. ارسال رویداد به ارتباط فعال، مجوز و پردازشگر نیاز دارد."),
  scopes:t("Request only the permissions your client needs. The server also checks membership and workspace access.","فقط دسترسی‌های لازم را درخواست کنید. سرور عضویت و دسترسی فضای کاری را نیز بررسی می‌کند.")
 };
 window.ResanaReference=({meta,doc})=>{
   const name=local(meta.name),id=meta.id,rows={handbook:[],api:[],features:[],workflows:[],tools:[],events:[],scopes:[]};
   $("mark").src=core?"../img/"+(id==="core"?"resana-mark":id+"-icon")+".svg":"mark.svg";
   const depth=core?5:location.pathname.includes("/masir-web/public/reference/")?3:4;
   const guide=offline?"../../"+id+"-"+lang+".html":standalone?"../".repeat(depth)+"docs/explore.html?lang="+lang:
     core?(id==="core"?"/guide":"/products/"+id)+"?lang="+lang:"/"+lang+"/docs";
   $("guide").href=$("back").href=standalone||offline?themeLink(guide):guide;
   $("brand").textContent=name;document.title=name+" · API";
   $("guide").setAttribute("aria-label",name+" · "+$("back").textContent);
   const full=t("API & integrations","API و اتصال‌ها");
   $("title").textContent=full;
   let mode="api",group="",filter="";
   function disclosure(label,content){
     const el=make("details");el.append(make("summary",label),code(content));return el;
   }
   const hasManual=!offline||root.dataset.manual==="true";
   function manual(page,label,section,words=""){
     const href=offline||standalone&&(!core||id==="core")?guide:
       (core?"guide-"+id:"guide")+".html?lang="+lang;
     const link=make("a");link.href=themeLink(href+"#"+page);
     link.dataset.chapter=page;
     const icon=art?.topic(words)||art?.section(section);
     if(icon)link.append(icon);
     link.append(make("span",label));
     return link;
   }
   if(hasManual){
     const menu=$("manual-pages");
     menu.ariaLabel=t("Product manual","مستندات محصول");
     menu.hidden=false;
     const heading=make("strong",menu.ariaLabel);
     const chapters=make("details"),summary=make("summary");
     chapters.className="manual-chapters";
     summary.append(make("span",t("Step-by-step guides","آموزش هر قابلیت")),make("small",number(meta.handbook.length)));
     chapters.append(summary);
     for(const row of meta.handbook)chapters.append(manual("guide/"+row.id,row[lang][0],"handbook",row.en[0]));
     menu.replaceChildren(heading,
       manual("features",t("Browse features","مرور امکانات"),"features"),
       manual("ai",t("Use the AI assistant","کار با دستیار هوشمند"),"tools"),
       manual("kubernetes",t("Kubernetes and Helm","کوبرنتیز و هلم"),"api","infrastructure"),
       manual("docker",t("Install with Docker","نصب با داکر"),"api"),
       manual("ansible",t("Ansible releases","انتشار با انسیبل"),"workflows"),
       chapters);
   }
   function expandRefs(node,depth=0){
     if(!node||typeof node!=="object"||depth>5)return node;
     if(node.$ref?.startsWith("#/")){
       const found=node.$ref.slice(2).split("/").reduce((p,n)=>p?.[n.replaceAll("~1","/").replaceAll("~0","~")],doc);
       if(found)return expandRefs(found,depth+1);
     }
     if(Array.isArray(node))return node.map(n=>expandRefs(n,depth+1));
     return Object.fromEntries(Object.entries(node).map(([k,v])=>[k,expandRefs(v,depth+1)]));
   }
   const sections=new Map();
   const stages=[t("Before you start","پیش‌نیازها"),t("Steps","مراحل انجام"),t("Result & recovery","نتیجه و رفع مشکل")];
   for(const [index,guide] of (meta.handbook||[]).entries()){
     const [heading,...body]=guide[lang];
     rows.handbook.push({slug:guide.id,group:t("Feature guides","راهنمای امکانات"),badge:number(index+1),name:heading,caption:body[0],text:guide.en.join(" ")+" "+guide.fa.join(" "),render:a=>{
       const tabs=make("div"),panel=make("div"),text=make("p");
       tabs.className="chapter-tabs";tabs.setAttribute("role","tablist");tabs.ariaLabel=heading;
       panel.id="guide-"+guide.id;panel.className="chapter";panel.setAttribute("role","tabpanel");panel.tabIndex=0;
       panel.append(text);
       function select(i,focus=false){
         for(const [k,tab] of [...tabs.children].entries()){
           tab.setAttribute("aria-selected",String(k===i));tab.tabIndex=k===i?0:-1;
         }
         if(focus)tabs.children[i].focus();
         panel.setAttribute("aria-labelledby",tabs.children[i].id);
         text.textContent=body[i];
       }
       for(const [i,name] of stages.entries()){
         const tab=button(name,()=>select(i));
         tab.id=panel.id+"-"+i;
         tab.setAttribute("role","tab");tab.setAttribute("aria-controls",panel.id);
         tab.onkeydown=e=>{
           const step=fa?-1:1;
           const to={ArrowRight:i+step,ArrowLeft:i-step,Home:0,End:2}[e.key];
           if(typeof to==="number"){e.preventDefault();select((to+3)%3,true)}
         };
         tabs.append(tab);
       }
       a.append(tabs,panel);
       if(hasManual){
         const reader=manual("guide/"+guide.id,t("Read the full guide","مطالعهٔ راهنمای کامل"),"handbook",guide.en[0]);
         reader.className="read-chapter";
         a.append(reader);
       }
       const drawing=art?.drawing(guide.en[0],"tools");
       if(drawing){a.classList.add("drawn");a.append(drawing)}
       select(1);
     }});
   }
   for(const [path,entry] of Object.entries(doc.paths))for(const verb of methods){
     const op=entry[verb];if(!op)continue;
     const tag=op.tags?.[0]||path.split("/").filter(s=>s&&!/^v\d+$/.test(s)&&s!=="platform")[0]||"API";
     const summary=prose(op.summary)||op.operationId||path;
     const section=title(tag.replaceAll("_"," "));
     const row={group:section,badge:verb,name:path,caption:summary,text:json([op.description,op.tags,op.operationId,op.parameters]),render:a=>{
       if(op.description){
         const detail=make("p",prose(op.description));detail.dir="auto";a.append(detail);
       }
       a.append(copy(verb.toUpperCase()+" "+path,t("Copy operation","کپی مسیر")));
       const security=op.security??doc.security;
       if(security?.length)a.append(disclosure(t("Authentication","احراز هویت"),security));
       const params=[...(entry.parameters||[]),...(op.parameters||[])];
       if(params.length)a.append(make("h3",t("Parameters","پارامترها")),code(expandRefs(params)));
       if(op.requestBody)a.append(make("h3",t("Request body","بدنهٔ درخواست")),code(expandRefs(op.requestBody)));
       a.append(make("h3",t("Responses","پاسخ‌ها")));
       for(const [status,resp] of Object.entries(op.responses||{})){
         a.append(disclosure(status+" · "+prose(resp.description),expandRefs(resp)));
       }
       a.append(disclosure("OpenAPI · "+(op.operationId||path),op));
     }};
     rows.api.push(row);if(!sections.has(section))sections.set(section,[]);sections.get(section).push(row);
   }
   for(const [section,ops] of sections){
     rows.features.push({group:"API",badge:number(ops.length),name:section,caption:ops.slice(0,2).map(r=>r.caption).join(" · "),text:ops.map(r=>r.caption+" "+r.name).join(" "),render:a=>{
       for(const op of ops){
         const entry=make("a",op.badge.toUpperCase()+" · "+op.caption);
         entry.className="operation";entry.href=permalink("api",op);a.append(entry);
       }
     }});
   }
   for(const play of meta.workflows||[]){
     const group=play.guidance?t("AI brief available","با گزارش دستیار"):play.model?t("Model summary","تحلیل مدل"):t("Tool sequence","اجرای ابزار");
     const agent=play.agent||(talent.includes(id)?"resana.talent_copilot":"resana.hire_copilot");
     const payload={agent,playbook:play.id,inputs:Object.fromEntries(play.inputs.map(k=>[k,k==="days"?30:"<"+k+">"])),locale:lang};
     const continuation=agent==="resana.talent_copilot" && play.inputs.includes("from_run");
     rows.workflows.push({slug:play.id,group,badge:number(play.steps.length),name:local(play.title),caption:play.steps.join(" → "),text:agent+" "+play.id+" "+play.inputs.join(" "),render:a=>{
       const team=agent==="resana.talent_copilot"?t("Career assistant","دستیار مسیر شغلی"):t("Hiring assistant","دستیار استخدام");
       a.append(make("strong",team));
       a.append(make("p",t("Use your signed-in workspace. Replace bracketed values with inputs you have permission to use.","در فضای کاری خود وارد شوید. مقدارهای داخل علامت‌های زاویه‌دار را با داده‌هایی جایگزین کنید که اجازهٔ استفاده از آن‌ها را دارید.")));
       if(continuation) a.append(make("p",t("Continue from the mentor search. Use the run and offering returned to you. Booking requires a separate confirmation.","از جست‌وجوی منتور ادامه دهید. شناسهٔ اجرا و گزینهٔ برگشتی خودتان را به کار ببرید. برای رزرو باید جداگانه تأیید کنید.")));
       const box=make("div"); box.className="workflow-request";
       const snippet=code(payload); snippet.dir="ltr";
       const note=make("p"); note.setAttribute("role","status");
       const copyLabel=t("Copy request body","کپی بدنهٔ درخواست");
       const copyRequest=copy(()=>snippet.textContent,copyLabel,snippet);
       if(play.guidance){
         const field=make("label",t("Response type","نوع پاسخ"));
         const picker=make("select");
         picker.dataset.guidance=play.id;
         const variants=[
           ["",t("Records only","فقط سوابق"),t("Read the records without a model analysis.","دریافت سوابق بدون تحلیل مدل.")],
           ["actions",t("Next steps","قدم‌های بعدی"),t("Draft a 30-minute plan from selected facts.","تهیهٔ برنامه‌ای ۳۰ دقیقه‌ای از داده‌های منتخب.")],
           ["risks",t("Risks","ریسک‌ها"),t("Identify a risk, how to check it and how to reduce it.","مشخص کردن ریسک و راه بررسی و کاهش آن.")],
           ["handover",t("Handover","تحویل کار"),t("Summarize the current status and what to do next.","خلاصهٔ وضعیت فعلی و کار بعدی.")]
         ];
         for(const [value,name] of variants) picker.append(new Option(name,value));
         const update=()=>{
           const mode=picker.value;
           snippet.textContent=json(mode?{...payload,input:{guidance:mode}}:payload);
           note.textContent=variants[picker.selectedIndex][2];
           copyRequest.textContent=copyLabel;
         };
         picker.addEventListener("change",update);update();
         field.append(picker);box.append(field,note);
         box.append(make("p",t("This changes the API example only. AI briefs use selected facts after the read steps and cannot call more tools.","فقط نمونهٔ درخواست API تغییر می‌کند. گزارش دستیار پس از دریافت سوابق از داده‌های منتخب استفاده می‌کند و نمی‌تواند ابزار دیگری را فراخوانی کند.")));
       }
       box.append(code("POST /platform/v1/agents/runs"),snippet,copyRequest);
       a.append(box);
       if(core&&!offline&&!standalone){
         const launch=make("a",continuation?t("Start with mentor search","شروع با جست‌وجوی منتور"):t("Review in Copilot","مرور در دستیار"));
         launch.href="/copilot?lang="+lang+"&playbook="+encodeURIComponent(continuation?"tajrobe_choose_mentor":play.id);
         a.append(launch);
       }
     }});
   }
   const definitions=window.ResanaToolSchema?.product===id?window.ResanaToolSchema.tools:{};
   const gated=new Set(meta.requires_activation || []);
   const approval=t("Requires activation","نیازمند فعال‌سازی");
   const availability=$("availability");
   availability.setAttribute("aria-label",t("Tool availability","دسترسی ابزار"));
   availability.replaceChildren(new Option(t("All tools","همهٔ ابزارها"),""),
     new Option(t("Standard setup","تنظیمات پایه"),"standard"),
     new Option(approval,"optional"));
   availability.onchange=()=>draw();
   for(const [tool,config] of Object.entries(meta.tools||{})){
     const kind=typeof config==="string"?config:config.class;
     const name=tool.startsWith(id+".")?tool:id+"."+tool;
     const schema=definitions?.[tool]?.class===kind?definitions[tool]:config;
     const optional=gated.has(tool);
     const details=prose(local(schema.description));
     const params=schema.parameters;
     const scope=schema.scope;
     const lead=details.split("\n")[0];
     const caption=lead?(lead.length>168?lead.slice(0,167).trimEnd()+"…":lead):title(tool.replaceAll("_"," "));
     const labels=[optional?approval:"",caption].filter(Boolean).join(" · ");
     rows.tools.push({group:kind,badge:kind,name,caption:labels,optional,
       text:[scope,details,...Object.keys(params?.properties||{})].filter(Boolean).join(" "),
       render:a=>{
       if(optional)a.append(make("p",t("This tool requires separate activation by the administrator. Check the connected product before planning a workflow.",
         "فعال‌سازی جداگانهٔ این ابزار با مدیر سامانه است. پیش از ساخت گردش کار، محصول متصل را بررسی کنید.")));
       if(details){
         const paragraph=make("p",details);
         paragraph.dir="auto";
         a.append(paragraph);
       }
       if(scope){
         const field=make("p",t("Required scope","مجوز لازم")+" · ");
         field.className="scope-name";
         field.append(make("code",scope));
         a.append(field);
       }
       a.append(copy(name,t("Copy tool name","کپی نام ابزار")));
       if(params){
         const fields=Object.entries(params.properties||{});
         const required=new Set(params.required||[]);
         if(fields.length){
           const terms=make("dl");
           terms.className="tool-fields";
           for(const [field,spec] of fields){
             const term=make("dt");
             term.append(make("code",field));
             if(required.has(field))term.append(make("small",t("Required","ضروری")));
             const types=spec.type||spec.anyOf?.map(x=>x.type).filter(Boolean).join(" / ");
             const explanation=[types,prose(local(spec.description))].filter(Boolean).join(" · ");
             const description=make("dd",explanation||local(spec.title)||field);
             description.dir="auto";
             terms.append(term,description);
           }
           a.append(terms);
         }else if(params.type==="object" && !params.$ref){
           a.append(make("p",t("No named inputs.","این ابزار ورودی نام‌گذاری‌شده ندارد.")));
         }
         a.append(disclosure(t("Input schema","طرح ورودی"),params),
           copy(json(params),t("Copy input schema","کپی طرح ورودی")));
       }else a.append(make("p",t("Use tools/list on the connected MCP server for the current input schema.",
         "برای دریافت طرح ورودی فعلی، در سرور MCP محصول tools/list را فراخوانی کنید.")));
       if(core&&!offline&&!standalone&&!optional){const link=make("a",t("Open Copilot","باز کردن دستیار"));const play=meta.workflows?.find(p=>p.steps.length===1&&p.steps[0]===name);
         link.href="/copilot?lang="+lang+(play?"&playbook="+encodeURIComponent(play.id):""); a.append(link)}
     }});
   }
   for(const [kind,events] of Object.entries({...meta.events,webhooks:meta.webhook_events})){
     if(!Array.isArray(events))continue;
     for(const event of events)rows.events.push({group:kind,badge:kind,name:event,caption:kind==="consumes"?t("Inbound event","رویداد دریافتی"):kind==="publishes"?t("Published event","رویداد خروجی"):kind,render:a=>{
       a.append(copy(event,t("Copy event","کپی رویداد")));
       if(kind==="publishes"||kind==="consumes")a.append(code({type:event,topic:event.slice(0,event.lastIndexOf("."))}));
     }});
   }
   const scopes=meta.scopes||Object.values(doc.components?.securitySchemes||{}).flatMap(s=>Object.values(s.flows||{}).flatMap(f=>Object.entries(f.scopes||{}).map(([name,description])=>({name,description}))));
   for(const s of scopes){
     const kind=s.staff_only?"Staff":s.agent?"Agent":"Scope";
     rows.scopes.push({group:kind,badge:kind,name:s.name||s,caption:local(s.description),render:a=>{a.append(copy(s.name||s,t("Copy scope","کپی دسترسی")),code(s))}});
   }
   for(const role of meta.roles||[])rows.scopes.push({group:"Roles",badge:"Role",name:role,render:a=>a.append(code(role))});
   const keyFor=(section,r)=>r.slug||(section==="features"?r.name:r.badge+" "+r.name);
   function permalink(section,r){
     const url=new URL(location.href);url.search="";url.hash="";
     if(core)url.searchParams.set("product",id);
     url.searchParams.set("lang",lang);
     url.searchParams.set("section",section);
     url.searchParams.set("item",keyFor(section,r));
     return url.href;
   }
   const normalize=s=>s.normalize("NFKC").replaceAll("ي","ی").replaceAll("ك","ک").replace(/[‌‏]/g," ").replace(/\s+/g," ").trim().toLowerCase();
   function draw(){
     const needle=normalize($("search").value);
     const matched=rows[mode].filter(r=>(mode!=="tools"||!availability.value||r.optional===(availability.value==="optional"))&&(!group||group===r.group)&&(!filter||filter===r.badge)&&normalize([r.badge,r.name,r.caption,r.group,r.text].join(" ")).includes(needle));
     $("count").textContent=number(matched.length);
     $("reset").hidden=Boolean(matched.length)&&!needle&&!filter&&!group&&!availability.value;
     $("notice").textContent=matched.length?"":t("No matches. Clear a filter or try another term.","نتیجه‌ای نیست. فیلتر را حذف یا عبارت دیگری وارد کنید.");
     art?.release?.($("list"));
     $("list").replaceChildren();
     for(const r of matched){
       const row=make("details"),summary=make("summary"),body=make("article"),label=make("span");
       if(mode==="handbook"||mode==="features"||mode==="workflows")label.textContent=r.name;else label.append(make("code",r.name));
       if(mode==="tools")row.classList.add("tool-entry");
       if(r.caption){
         const text=make("small",r.caption);
         text.dir="auto";
         label.append(text);
       }
       const sign=["handbook","features","workflows"].includes(mode)&&art&&(art.topic(r.name)||art.topic(r.text||"")||art.section(mode));
       summary.append(make("b",r.badge),...(sign?[sign]:[]),label);
       row.append(summary,body);
       const section=mode;
       row.ontoggle=()=>{
         if(!row.open||body.childNodes.length)return;
         r.render(body);
         if(art && section!=="handbook"){
           const fallback={api:"terminal",tools:"agent",features:"journal",events:"relay",scopes:"lock",workflows:"workflow"};
           const words=[r.name,r.caption].filter(Boolean).join(" ").replace(/[_.\/:-]+/g," ");
           const picture=art.drawing(words,fallback[section]||"journal");
           if(picture){body.classList.add("drawn");body.append(picture)}
         }
         const link=make("a",t("Link to this entry","لینک به این بخش"));
         link.href=permalink(section,r);
         const bar=make("div");bar.className="permalink";bar.append(link,copy(link.href,t("Copy link","کپی لینک")));
         body.append(bar);
       };
       $("list").append(row);
     }
     $("method").value=filter;
   }
   function nav(id,entries,selected,choose,sign){
     $(id).replaceChildren(...entries.map(([key,title,count])=>{
       const b=button(title,()=>choose(key));
       if(id==="modes")b.dataset.section=key;
       b.setAttribute("aria-pressed",String(key===selected));b.append(make("small",number(count)));
       const mark=key&&sign?.(key);if(mark)b.prepend(mark);return b;
     }));
   }
   const glyphs={
    core:"M12 1 22 7v11l-10 5-10-5V7ZM2 7l10 5 10-5M12 12v11M7 4l10 5",
    kadr:"M3 3h18v18H3zM9 3v18M15 3v18M5 8h2m4 4h2m4 4h2",
    niroo:"M3 21V10h6v11m0 0V5h6v16m0 0V2h6v19M1 21h22",
    fori:"M15 1 3 14h8l-2 9L21 10h-8Z",
    ahanroba:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 7 7M6 10h8m-4-4v8",
    moaref:"M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14-7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 11l8-5M8 13l8 5",
    pazira:"M3 22V3h18v19M8 22V6l9-2v17l-9 1Zm3-9h1",
    vaght:"M3 5h18v16H3ZM3 10h18M7 2v6m10-6v6m-9 6 3 3 5-5",
    tavan:"M3 3h18v18H3ZM6 8l2 2 4-4m2 3h4M6 16l2 2 4-4m2 3h4",
    sohbat:"M3 3h18v15H9l-6 4Zm4 6v2m5-5v8m5-6v4",
    tik:"M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM7 12l4 4 6-8",
    shafaf:"M2 8l10-5 10 5H2ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20",
    tajrobe:"M9 21h6M9 18h6M8.5 15a6.5 6.5 0 1 1 7 0L15 18H9ZM12 18v-6m-2-2 2 2 2-2",
    jooya:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 7 7M7 10l2 2 4-4",
    separ:"M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM12 7v9m-4-7h8M8 9l-2 4h4Zm8 0-2 4h4Z",
    masir:"M8 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 19h9a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h9",
    jaryan:"M2 7q5-5 10 0t10 0M2 12q5-5 10 0t10 0M2 17q5-5 10 0t10 0",
    vitrin:"M3 9V3h18v6M3 9q0 3 3 3t3-3q0 3 3 3t3-3q0 3 3 3t3-3M4 12v9h16v-9M9 21v-5h6v5"
   };
   $("identity-glyph").setAttribute("d",glyphs[id]||glyphs.core);
   const map=$("workmap"), caption=$("station-caption");
   $("stations").setAttribute("aria-label",t("Open a reference section","باز کردن بخش راهنما"));
   const stations=[...map.querySelectorAll("[data-station]")].filter(station=>{
     if(rows[station.dataset.station].length)return true;
     station.remove();
     return false;
   });
   const shortcut=e=>!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
   function focus(item){
     if(!item?.isConnected)return;
     item.focus({preventScroll:true});
     item.scrollIntoView({block:"nearest",inline:"nearest"});
   }
   function move(event,items){
     if(!shortcut(event)||!items.length)return false;
     const i=items.indexOf(event.target);
     if(i<0)return false;
     const step=fa?-1:1;
     const to={ArrowLeft:i-step,ArrowRight:i+step,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:items.length-1}[event.key];
     if(typeof to!=="number")return false;
     event.preventDefault();
     focus(items[(to+items.length)%items.length]);
     return true;
   }
   for(const name of ["modes","groups"]){
     $(name).addEventListener("keydown",event=>move(event,[...$(name).children]));
   }
   let origin=null, searchOrigin=null, searchResult=null;
   const label=station=>modes[station.dataset.station]+" · "+number(rows[station.dataset.station].length);
   const restore=()=>{caption.textContent=t("Choose a station","انتخاب بخش از روی تصویر");};
   restore();
   for(const station of stations){
     const destination=station.dataset.station;
     station.setAttribute("aria-label",label(station));
     const show=()=>{caption.textContent=label(station)};
     station.onfocus=station.onmouseenter=show;
     station.onblur=station.onmouseleave=restore;
     station.onclick=()=>navigate(destination,station);
     station.onkeydown=event=>{
       if(!shortcut(event)||move(event,stations))return;
       if(["Enter"," "].includes(event.key)){event.preventDefault();station.onclick();}
     };
   }
   const zoom=$("station-size");
   function controls(){
     const large=map.classList.contains("large");
     zoom.setAttribute("aria-pressed",String(large));
     zoom.textContent=large?t("Reduce","کوچک‌تر"):t("Enlarge","بزرگ‌تر");
   }
   zoom.onclick=()=>{map.classList.toggle("large");controls();focus(zoom)};
   map.addEventListener("keydown",e=>{
     if(shortcut(e)&&e.key==="Escape"&&map.classList.contains("large")){
       e.preventDefault();map.classList.remove("large");controls();focus(zoom);
     }
   });
   controls();

   function navigate(next,station=null){
     origin=station;
     searchOrigin=null;
     searchResult=null;
     const url=new URL(location.href);
     for(const k of ["item","tool"])url.searchParams.delete(k);
     url.searchParams.set("section",next);
     history.pushState(null,"",url);
     $("lang").href=themeLink(go("lang",t("fa","en")));
     switchMode(next);
     focus(document.querySelector("#modes [aria-pressed=true]"));
   }
   window.addEventListener("popstate",()=>location.reload());
   function switchMode(next){
     mode=next;
     for (const station of stations) station.setAttribute("aria-pressed",String(station.dataset.station===mode));
     $("title").textContent=mode==="handbook"?name+" · "+modes[mode]:full;
     document.title=name+" · "+modes[mode];
     $("download").hidden=mode!=="api"&&mode!=="features";
     $("groups").hidden=mode==="handbook";
     filter="";group="";$("search").value="";$("method").value="";
     availability.hidden=mode!=="tools"||!gated.size;
     availability.value="";
     $("description").textContent=(next==="features"?local(meta.summary)+" ":"")+hint[mode];
     $("sub").textContent=modes[mode];$("method").hidden=mode!=="api";
     nav("modes",Object.keys(rows).filter(k=>rows[k].length).map(k=>[k,modes[k],rows[k].length]),mode,navigate,art?.section);
     const data=new Map();for(const r of rows[mode])data.set(r.group,1+(data.get(r.group)||0));
     const authority={read:t("Read","مشاهده"),write:t("Edit","ویرایش"),
       outward:t("External action","اقدام بیرونی"),critical:t("Sensitive action","اقدام حساس")};
     const entries=[["",t("All","همه"),rows[mode].length],...[...data].map(([k,v])=>
       [k,mode==="tools"&&Object.hasOwn(authority,k)?authority[k]:k,v])];
     function choose(k){
       group=k;
       [...$("groups").children].forEach((item,i)=>item.setAttribute("aria-pressed",String(entries[i][0]===k)));
       draw();
       focus($("groups").querySelector("[aria-pressed=true]"));
     }
     nav("groups",entries,group,choose);
     draw();
   }
   $("method").add(new Option(t("All methods","همهٔ متدها"),""));
   for(const m of new Set(rows.api.map(r=>r.badge)))$("method").add(new Option(m.toUpperCase(),m));
   $("method").onchange=()=>{filter=$("method").value;draw()};
   $("search").oninput=draw;
   $("reset").onclick=()=>{switchMode(mode);searchOrigin=null;searchResult=null;focus($("search"))};
   $("reset").textContent=t("Reset filters","حذف فیلترها");
   document.addEventListener("keydown",e=>{
     if(!shortcut(e))return;
     const current=document.activeElement, field=$("search");
     if(current===field){
       if(e.key==="Enter"){
         e.preventDefault();
         searchResult=$("list").querySelector("summary");
         focus(searchResult);
       }else if(e.key==="Escape"){
         e.preventDefault();
         if(field.value){field.value="";draw()}
         else {
           focus(searchOrigin?.isConnected?searchOrigin:$("modes").querySelector("[aria-pressed=true]"));
           searchOrigin=null;
         }
       }
       return;
     }
     if(current?.matches("input,select,textarea,[contenteditable]"))return;
     if(e.key==="/"){
       e.preventDefault();searchOrigin=current===document.body?null:current;focus(field);return;
     }
     if(e.key!=="Escape")return;
     const expanded=current?.closest("details[open]");
     if(expanded){
       e.preventDefault();expanded.open=false;focus(expanded.querySelector("summary"));
     }else if(current===searchResult){
       e.preventDefault();searchResult=null;focus(field);
     }else if(origin&&$("modes").contains(current)){
       e.preventDefault();focus(origin);origin=null;
     }
   });
   $("download").onclick=()=>{
     const a=make("a");a.download=id+".openapi.json";a.href=URL.createObjectURL(new Blob([json(doc)],{type:"application/json"}));
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   };
   const open=q.get("section");switchMode(Object.hasOwn(rows,open)&&rows[open].length?open:"api");
   if(q.has("item")){
     const item=rows[mode].findIndex(row=>keyFor(mode,row)===q.get("item"));
     if(item>=0){
       const row=$("list").children[item];row.open=true;
       requestAnimationFrame(()=>{row.scrollIntoView({block:"start"});row.querySelector("summary").focus({preventScroll:true})});
     }else $("notice").textContent=t("That entry is no longer available in this version.","این بخش در نسخهٔ فعلی در دسترس نیست.");
   }else if (mode==="tools" && q.get("tool")) {
     $("search").value=q.get("tool").slice(0,120);
     draw();
   }
 };
 const script=make("script");script.src=catalogURL;
 script.onerror=()=>{$("notice").textContent=t("Could not load the reference. Reload this page.","بارگذاری راهنما ناموفق بود. صفحه را دوباره باز کنید.")};
 if(!toolsURL) document.head.append(script);
 else {
   const schema=make("script");
   schema.src=toolsURL;
   schema.onload=schema.onerror=()=>document.head.append(script);
   document.head.append(schema);
 }
})();
