
(()=>{var Ce=(e=220,t=190)=>({id:"floor",solids:[{at:[0,0,-12],size:[e,t,12],r:16,tone:"paper",marks:[{rect:[12,12,e-24,t-24,10],dash:!0}]}]}),_e=(e,t,r,n,o,l)=>Array.from({length:n},(h,s)=>({on:l,line:[[e,t-s*o],[e+r*(s===n-1?.55:s%2?.85:1),t-s*o]],bold:!0})),ee=([e,t,r],n,o,l=0)=>[{at:[e,t,r],size:[n,9,o],cut:"front",r:7,marks:[{rect:[.5,o-17,n-1,16.5,6],fill:"accent"},{circle:[10,o-8.5,2],fill:"paper"},{circle:[18,o-8.5,2],fill:"paper"},..._e(12,o-30,n-24,l,11,"front")]}],O=([e,t,r],n,o,[l,h],s={})=>{let{gap:d=5,on:g=[],group:f,tick:V=!0}=s;return Array.from({length:n*o},(C,y)=>({at:[e+y%n*(l+d),t,r+(o-1-Math.floor(y/n))*(h+d)],size:[l,3,h],cut:"front",r:3,tone:"tint",key:!0,...f?{group:f}:{},on:g.includes(y),marks:V?[{line:[[l*.3,h*.5],[l*.45,h*.3],[l*.72,h*.72]],when:"on",bold:!0}]:[]}))},Q=([e,t,r],n,o,[l,h],s={})=>{let{gap:d=6,on:g=[],group:f,height:V=6}=s;return Array.from({length:n*o},(C,y)=>({at:[e+y%n*(l+d),t+Math.floor(y/n)*(h+d),r],size:[l,h,V],r:4,tone:"tint",key:!0,...f?{group:f}:{},on:g.includes(y)}))},ce=([e,t,r],n,o,l=1,h=4)=>Array.from({length:l},(s,d)=>({at:[e+d%2*3,t+d%3*2,r+d*5],size:[n,o,4],r:4,key:!0,marks:d===l-1?[{circle:[13,14,6],fill:"tint"},{line:[[25,11],[n-10,11]],bold:!0},{line:[[25,18],[n-22,18]]},...Array.from({length:h},(g,f)=>({line:[[8,31+f*8],[n-(f%2?20:9),31+f*8]]}))]:[]})),Y=([e,t,r],n=1,o=!1)=>[{at:[e,t,r],size:[22*n,22*n,4],round:!0,tone:"accent"},{at:[e+3.5*n,t+3.5*n,r+4],size:[15*n,15*n,19*n],round:!0,tone:"paper",key:!0,on:o},{at:[e+2*n,t+2*n,r+4+19*n],size:[18*n,18*n,18*n],ball:!0,tone:"tint"}],ue=([e,t,r],n,o,l=3,h="paper")=>[{at:[e,t,r],size:[n,8,o],cut:"front",tone:h,poly:[[.04,.24],[.16,.24],[.18,0],[.36,.24],[.96,.24],[1,.3],[1,.94],[.96,1],[.04,1],[0,.94],[0,.3]],marks:_e(n*.13,o*.8,n*.72,l,o*.17,"front")}],Oe=([e,t,r],n,o=13,l=6,h=[])=>n.map((s,d)=>({at:[e+d*(o+l),t,r],size:[o,o,s],r:2,tone:"tint",key:!0,on:h.includes(d)})),ge=([e,t,r],n,o=26)=>Array.from({length:n},(l,h)=>({at:[e,t,r+h*6],size:[o,o,5],round:!0,key:!0,marks:h===n-1?[{circle:[o/2,o/2,o/3.4],fill:"tint"}]:[]})),Ne=([e,t,r],n=40,o=78)=>[{at:[e,t,r],size:[n,7,o],cut:"front",r:7,tone:"accent",marks:[{rect:[4,8,n-8,o-16,3],fill:"paper"}]}],Ue=([e,t,r],n=56,o=68,l=!0)=>[{at:[e,t,r],size:[n,9,o],cut:"front",tone:"paper",key:!0,on:l,poly:[[.5,0],[.82,.2],[.97,.45],[1,.86],[.72,.9],[.5,1],[.28,.9],[0,.86],[.03,.45],[.18,.2]],marks:[{line:[[n*.28,o*.52],[n*.45,o*.35],[n*.74,o*.68]],bold:!0}]}],c=(e,t,r={})=>({at:e,size:t,r:4,...r});var a=([e,t,r],n,o,l=0)=>[e+n,t+o,r+l],w=(e,t=5)=>c(e,[80,72,t],{r:10,tone:"tint"}),k=(e,t,r,n=[],o={})=>c(e,[t,6,r],{r:4,cut:"front",marks:n,key:!0,...o}),he=(e,t,r)=>k(e,t,t,r,{round:!0}),R=(e,t,r)=>({circle:[e,t,r],fill:"accent"}),v=(e,t,r,n=!1)=>({line:[[e,t],[e+r,t]],bold:n}),Ee=(e,t,r)=>({line:[[e,t+r*.5],[e+r*.36,t+r*.12],[e+r,t+r*.92]],bold:!0}),N=(e,t,r,n)=>Array.from({length:n},(o,l)=>v(e,t-l*6,r*(l===n-1?.6:1),l===0)),be=(e,t)=>[R(e+8,t+11,4),{rect:[e,t,16,6,3],fill:"tint"}],We=(e,t)=>he(e,t,[{circle:[t*.5,t*.5,t*.41]},{line:[[t*.5,t*.8],[t*.5,t*.5],[t*.72,t*.41]],bold:!0},R(t*.5,t*.5,t*.05)]),Ke=(e,t)=>[k(e,65,62,[{rect:[2,46,61,14,3],fill:"accent"}],{key:!1}),...[11,46].map(r=>k(a(e,r,2,55),7,14,[],{tone:"tint"})),...O(a(e,6,6,6),4,3,[10,9],{gap:4,group:t,on:[6]})],ur=(e,t,r)=>Array.from({length:t},(n,o)=>c(a(e,o%2*3,0,o*11),[r-o%2*6,40,11],{r:3,key:!0,tone:o%2?"tint":"paper",marks:[{on:"front",line:[[6,5],[r-14,5]],bold:!0},{on:"side",rect:[6,3,19,5,2],fill:"accent"}]})),ye=(e,t,r)=>[c(a(e,0,4),[54,5,3],{r:2,tone:"depth"}),c(a(e,t,0,3),[14,14,9],{round:!0,tone:"paper",key:!0,group:r,on:t>28})],Xe={calendar:(e,t)=>[w(e),...Ke(a(e,7,12,5),t),...Q(a(e,12,40,5),3,1,[14,18],{gap:7,group:t+"-days",on:[1]})],booking:(e,t)=>[w(e),...Ke(a(e,3,4,5),t),c(a(e,33,44,5),[42,16,9],{tone:"depth"}),We(a(e,32,49,12),44),...Y(a(e,7,38,5),.86)],availability:(e,t)=>[w(e),k(a(e,9,9,5),56,50,[...N(8,37,38,2),v(7,9,40)]),We(a(e,36,17,21),43),...ye(a(e,11,37,5),6,t),...ye(a(e,11,53,5),33,t)],microphone:e=>[c(a(e,11,11),[57,53,8],{round:!0,tone:"tint",key:!0}),c(a(e,35,32,8),[8,8,17],{round:!0,tone:"accent"}),k(a(e,15,31,23),49,7,[],{tone:"depth"}),...[15,58].map(t=>k(a(e,t,32,25),6,28,[],{tone:"tint"})),c(a(e,24,22,32),[31,25,49],{cut:"front",r:15,key:!0,marks:[v(9,37,13,!0),v(6,31,19),v(6,25,19),v(9,19,13),R(15,8,2)]})],camera:e=>[w(e),c(a(e,33,30,5),[16,14,22],{r:3,tone:"depth"}),c(a(e,6,19,25),[64,28,38],{cut:"front",r:7,key:!0,marks:[R(54,28,3),v(46,9,15)]}),c(a(e,12,43,27),[34,14,34],{round:!0,cut:"front",tone:"accent",key:!0,marks:[{circle:[17,17,11],fill:"tint"},R(17,17,6),{circle:[14,21,2],fill:"paper"}]}),c(a(e,45,26,63),[14,13,5],{round:!0,tone:"tint",key:!0})],waveform:(e,t)=>[w(e),k(a(e,2,10,5),76,61,[v(4,29,68),v(5,8,63)]),...[9,15,32,24,40,19,29,11,16].map((r,n)=>k(a(e,7+n*7.6,16,35-r/2),5,r,[],{r:2,group:t,on:n===4})),...ye(a(e,12,42,5),18,t+"-play")],interview:(e,t)=>[...ee(a(e,0,6),80,68),...[0,1].map(r=>k(a(e,6+35*r,15,10),32,34,be(8,10),{group:t,on:r===0})),c(a(e,14,48),[51,18,9],{r:8,tone:"tint"}),...[0,1,2].map(r=>c(a(e,20+r*15,51,9),[11,11,4],{key:!0,round:!0,on:r===1}))],compare:(e,t)=>[w(e),...[0,1].map(r=>k(a(e,3+36*r,7+15*r,5),38,60,[...N(6,50,24,3),...N(6,19,23,2),{rect:[4,26,30,8,2],fill:r?"accent":"tint"}],{group:t,on:r===1})),c(a(e,14,44,5),[54,20,6],{key:!0,marks:[{line:[[6,10],[12,4],[12,16],[6,10],[47,10],[41,4],[41,16],[47,10]],bold:!0}]})],contract:e=>[...ce(a(e,0,0),47,64,2,3),c(a(e,59,7),[16,16,58],{r:5,tone:"tint",key:!0,marks:[{on:"front",line:[[8,8],[8,48]],bold:!0}]}),c(a(e,57,5,58),[20,20,13],{r:6,tone:"accent",key:!0}),c(a(e,49,39),[28,28,8],{round:!0,tone:"depth"}),c(a(e,51,41,8),[24,24,9],{round:!0,key:!0,marks:[Ee(6,5,12)]})],balance:e=>[c(a(e,19,11),[42,49,7],{r:7,tone:"depth"}),c(a(e,35,30,7),[9,10,65],{round:!0,tone:"accent"}),k(a(e,5,33,61),70,6,[],{tone:"tint"}),he(a(e,33,39,58),13,[R(6,6,3)]),...[1,50].flatMap(t=>[k(a(e,t+4,34,24),21,36,[{line:[[1,1],[10,34],[19,1]],bold:!0}],{tone:"tint"}),c(a(e,t,21,16),[29,29,9],{r:10,key:!0,marks:[{circle:[14,14,8],fill:"tint"}]})])],calculator:(e,t)=>[w(e),k(a(e,6,7,5),55,70,[{rect:[6,50,43,13,2],fill:"depth"},v(30,56,14,!0)]),...O(a(e,12,13,12),3,3,[11,11],{gap:5,group:t,on:[5],tick:!1}),...[0,1,2].map(r=>c(a(e,49,39,5+r*6),[25,25,6],{round:!0,tone:r===2?"paper":"tint",key:!0}))],receipt:e=>[w(e),c(a(e,10,9,5),[60,41,23],{tone:"tint",key:!0,marks:[{on:"front",line:[[10,11],[50,11]],bold:!0}]}),k(a(e,18,15,28),44,47,[...N(6,40,31,4),v(6,14,32),v(22,7,15,!0)]),c(a(e,22,49,14),[35,21,3],{key:!0,marks:[v(5,7,24),v(5,13,18)]})],identity:e=>[w(e),k(a(e,34,22,5),12,60,[],{tone:"depth"}),k(a(e,3,31,14),74,48,[{rect:[4,6,25,30,3],fill:"tint"},...be(8,13),...N(35,31,31,3),v(35,9,18,!0),{rect:[29,40,16,4,2],fill:"depth"}]),k(a(e,36,32,56),8,15,[],{tone:"accent"})],campus:(e,t)=>[w(e),c(a(e,8,4,5),[35,34,68],{r:3,tone:"paper"}),...O(a(e,13,38,19),2,4,[10,9],{gap:5,group:t,on:[4],tick:!1}),c(a(e,44,19,5),[28,35,39],{r:3,tone:"tint",key:!0,marks:[{on:"front",rect:[7,0,14,19,1],fill:"accent"},{on:"front",line:[[6,30],[22,30]],bold:!0}]}),...Q(a(e,42,55,5),2,1,[14,10],{gap:3,height:3})],workflow:(e,t)=>[w(e),k(a(e,3,4,5),74,61,[{line:[[17,31],[36,31],[36,46],[58,46]]},{line:[[36,31],[36,15],[58,15]]}]),...[[10,27],[51,43],[51,11]].map(([r,n],o)=>k(a(e,r,10,n),18,18,[o===1?Ee(4,4,10):R(9,9,3)],{group:t,on:o===1})),...Q(a(e,12,39,5),3,1,[15,17],{group:t+"-task",on:[1]})],controls:(e,t)=>[w(e),...[9,32,53].flatMap((r,n)=>ye(a(e,12,r,5),[4,36,16][n],t)),k(a(e,9,3,5),61,28,[...N(6,19,35,2),R(49,15,5)])],archive:(e,t)=>[w(e),...[0,1,2].map(r=>c(a(e,11,7,5+r*21),[57,r===1?56:40,20],{key:!0,tone:r===1?"paper":"tint",r:4,group:t,on:r===1,marks:[{on:"front",rect:[16,7,25,7,2],fill:"paper"},{on:"front",line:[[21,10],[37,10]],bold:!0}]}))],certificate:e=>[w(e),k(a(e,3,12,5),68,54,[{rect:[4,4,60,46,4]},...N(10,41,47,3),v(9,11,20)]),...[45,59].map(t=>c(a(e,t,29,5),[11,5,22],{cut:"front",tone:"tint",poly:[[0,0],[.5,.28],[1,0],[1,1],[0,1]],key:!0})),he(a(e,40,32,18),34,[{circle:[17,17,13],fill:"tint"},Ee(9,10,15)])],approval:e=>[w(e),...ce(a(e,8,8,5),49,58,2,3),c(a(e,42,29,16),[33,30,9],{r:5,tone:"accent",key:!0,marks:[{on:"front",line:[[5,4],[28,4]]}]}),c(a(e,46,32,25),[25,24,7],{r:6,tone:"tint"}),c(a(e,51,37,32),[15,15,17],{round:!0}),{at:a(e,46,32,44),size:[25,25,25],tone:"tint",ball:!0,key:!0}],scanner:e=>[w(e),c(a(e,8,12,5),[63,53,13],{r:5,key:!0,marks:[{on:"front",circle:[53,7,3],fill:"accent"},{on:"front",line:[[7,6],[42,6]],bold:!0}]}),k(a(e,8,6,16),63,55,[{rect:[5,5,53,45,4],fill:"tint"}],{tone:"paper"}),c(a(e,16,19,18),[45,39,3],{key:!0,marks:[...be(5,15),...N(25,28,14,3),v(5,8,34)]}),c(a(e,9,38,22),[59,3,3],{tone:"accent",key:!0})],reward:e=>[c(a(e,10,12),[58,51,38],{tone:"paper",key:!0,marks:[{on:"front",rect:[23,0,12,38],fill:"depth"},{on:"side",rect:[20,0,11,38],fill:"depth"}]}),c(a(e,7,9,38),[64,57,10],{tone:"tint",key:!0,marks:[{rect:[26,0,12,57],fill:"accent"},{rect:[0,22,64,12],fill:"accent"}]}),...[16,38].map(t=>k(a(e,t,31,48),24,17,[{rect:[5,5,14,7,3],fill:"tint"}],{r:8})),c(a(e,33,29,48),[12,13,11],{r:4,tone:"depth",key:!0})],journal:e=>[w(e),...[2,41].flatMap((t,r)=>[c(a(e,t,8,5),[37,56,10],{r:4,tone:"depth"}),c(a(e,t+1,9,15),[35,54,4],{r:3,key:!0,marks:r===0?[v(5,10,24,!0),v(5,17,16),...N(5,43,25,3)]:[{rect:[5,7,25,16,2],fill:"tint"},...N(5,43,24,3)]})]),c(a(e,50,8,20),[8,33,3],{tone:"accent",key:!0,poly:[[0,0],[1,0],[1,1],[.5,.78],[0,1]]})],terminal:(e,t)=>[w(e),...ee(a(e,3,7,5),74,59),k(a(e,9,16,11),62,32,[{line:[[7,23],[16,16],[7,9]],bold:!0},v(20,9,12,!0),v(25,22,26),v(25,16,17)],{tone:"tint"}),...Q(a(e,9,39,5),5,2,[10,9],{gap:3,group:t,on:[3],height:4})],radar:e=>[w(e),c(a(e,29,19,5),[22,24,10],{tone:"depth"}),he(a(e,8,28,10),65,[{circle:[32,32,25]},{circle:[32,32,14]},{line:[[32,7],[32,57]],dash:!0},{line:[[7,32],[57,32]],dash:!0},{line:[[32,32],[48,50]],bold:!0},R(43,46,4),R(24,22,3),R(17,42,2)]),...Q(a(e,13,45,5),3,1,[14,14],{gap:5,height:4,on:[2]})],goal:e=>[w(e),...[16,54].map(t=>k(a(e,t,20,5),7,28,[],{tone:"depth"})),he(a(e,6,23,15),65,[{circle:[32,32,26],fill:"tint"},{circle:[32,32,18],fill:"paper"},R(32,32,10)]),c(a(e,36,29,44),[5,30,6],{r:2,tone:"depth",key:!0}),c(a(e,33,48,39),[12,14,16],{r:3,tone:"tint",key:!0})],learning:e=>[...ur(a(e,4,18),3,61),c(a(e,25,19,34),[37,35,14],{round:!0,tone:"depth"}),c(a(e,6,4,48),[73,64,6],{poly:[[0,.5],[.5,0],[1,.5],[.5,1]],key:!0,marks:[R(36,32,3),v(36,32,36)]}),c(a(e,75,34,20),[3,3,32],{round:!0,tone:"accent"}),c(a(e,72,31,14),[9,9,13],{r:3,tone:"tint",key:!0})],cardfile:(e,t)=>[w(e),...[0,1,2].map(r=>k(a(e,5+r*6,8+r*15,5),54,66-r*10,[...be(5,24),...N(26,36,23,3),v(6,14,36)],{tone:r===1?"tint":"paper",group:t,on:r===0})),k(a(e,3,56,5),74,21,[{rect:[21,6,32,9,2],fill:"paper"}],{tone:"tint"})],inbox:e=>[w(e),...[0,1].map(t=>k(a(e,8+t*8,10+t*16,5),54,55-t*13,[{line:[[3,49-t*13],[27,31-t*13],[51,49-t*13]],bold:!0}],{tone:t?"tint":"paper"})),...[4,71].map(t=>c(a(e,t,22,5),[6,40,19],{tone:"depth"})),k(a(e,3,60,5),74,22,[v(25,9,24,!0)],{tone:"tint",poly:[[0,0],[1,0],[1,1],[.68,1],[.6,.68],[.4,.68],[.32,1],[0,1]]})],relay:(e,t)=>[w(e),...[0,1,2].map(r=>c(a(e,5,5,5+r*19),[48,35,16],{key:!0,group:t,on:r===1,r:4,marks:[{on:"front",circle:[7,8,2.5],fill:"accent"},{on:"front",line:[[16,8],[38,8]],bold:!0}]})),c(a(e,56,23,5),[16,29,17],{tone:"tint",key:!0}),c(a(e,26,43,6),[33,8,5],{tone:"depth"}),c(a(e,20,44,5),[14,16,12],{key:!0}),...[22,29].map(r=>c(a(e,r,58,9),[3,10,4],{tone:"accent"}))],report:(e,t)=>[w(e),k(a(e,5,6,5),69,63,[...[14,28,42].map(r=>({line:[[6,r],[63,r]],dash:!0})),{line:[[8,12],[24,35],[38,25],[56,50]],bold:!0},R(24,35,3),R(38,25,3),R(56,50,3)]),...[14,25,19,38].map((r,n)=>c(a(e,6+18*n,39,5),[13,17,r],{key:!0,group:t,on:n===3}))]},hr=[["calculator","calculator|calculate|estimator|محاسبه|ماشین حساب|ماشین‌حساب"],["availability","availability|available hours|working hours|free time|time slots|ساعت کاری|ساعت‌های کاری|زمان آزاد|زمان‌های آزاد|بازه‌های آزاد"],["interview","live interview|interview room|مصاحبه زنده|مصاحبهٔ زنده|اتاق مصاحبه"],["compare","compare|comparison|diff|revisions|مقایسه|تفاوت|تغییرات متن"],["microphone","microphone|practice|rehears|voice|podcast|میکروفون|تمرین|صوتی"],["waveform","recording|transcript|audio|playback|رونوشت|صدا|ضبط|پیاده‌سازی صوت"],["camera","video|camera|webcam|ویدیو|ویدئو|دوربین|تماس تصویری"],["booking","booking|reschedule|appointment|reservation|زمان‌بندی|رزرو|نوبت"],["calendar","calendar|days off|holiday|تقویم|تعطیلات"],["receipt","payroll|invoice|receipt|payout|فیش حقوقی|صورتحساب|صورت‌حساب|رسید|تسویه"],["balance","lawyer|legal advice|consultation|dispute|مشاوره حقوقی|وکیل|اختلاف"],["contract","contract|agreement|clause|signature|employment offer|قرارداد|مفاد|امضا|بند قرارداد|پیشنهاد همکاری"],["scanner","scan|ocr|parse a|file upload|اسکن|تشخیص متن|بارگذاری فایل"],["certificate","credential|certificate|badge|گواهی|نشان مهارت|اعتبارنامه"],["cardfile","application file|applicant|candidate|candidates|résumé|resume|پرونده متقاضی|پروندهٔ متقاضی|متقاضی|داوطلب|رزومه"],["identity","profile|identity|account details|پروفایل|نمایه|هویت|مشخصات حساب"],["campus","company|companies|branch|office|employer|شرکت|شعبه|شعب|کارفرما"],["approval","approval|approve|decision|تأیید|تایید|تصمیم"],["reward","reward|incentive|bonus|gift|پاداش|هدیه"],["relay","webhook|connection|integration|connector|وب‌هوک|وب هوک|اتصال|یکپارچه"],["terminal","api reference|developer|endpoint|sandbox|terminal|مرجع api|مستندات api|توسعه‌دهند|محیط اجرا|ترمینال"],["journal","handbook|guide|manual|documentation|راهنما|کتابچه|مستندات"],["workflow","automation|workflow|pipeline|tool calls|گردش کار|گردش‌کار|فرایند|فرآیند|خودکارسازی|فراخوانی ابزار"],["controls","setting|preferences|threshold|criteria|filter|تنظیم|ترجیحات|آستانه|معیار|فیلتر"],["archive","history|archive|audit log|تاریخچه|سابقه|بایگانی|سوابق"],["radar","sources|sourcing|discovery|discover|منابع جذب|جذب نیرو|کشف"],["goal","goal|target|milestone|هدف|نقطه عطف"],["learning","lesson|learning|training|course|آموزش|درس|دوره|یادگیری"],["inbox","inbox|received|outbox|صندوق|پیام‌های دریافتی"],["report","report|analytics|trends|dashboard|گزارش|تحلیل|آمار|داشبورد"]],mr=hr.map(([e,t])=>({device:e,test:new RegExp(`(?<![\\p{L}\\u200c])(?:${t})`,"u")})),Qe=e=>mr.find(({test:t})=>t.test(e))?.device;var m=([e,t,r],n,o,l=0)=>[e+n,t+o,r+l];var K=(e,t=78,r=72)=>c(e,[t,r,5],{r:10,tone:"tint"}),Ye=(e,t,r,n={})=>c(e,[t,7,t],{round:!0,cut:"front",marks:[{circle:[t/2,t/2,r],fill:"paper"}],...n}),fr={...Xe,board:(e,t)=>[...ee(m(e,0,14),82,84),...O(m(e,7,23,9),3,3,[20,14],{group:t,on:[4]})],search:e=>[K(e),...ce(m(e,8,8,5),46,52,3),c(m(e,57,50,5),[7,7,22],{round:!0,tone:"accent"}),Ye(m(e,41,50,24),40,13,{tone:"accent",key:!0})],review:(e,t)=>[...ce(m(e,0,26),44,48,2),...ee(m(e,26,6),54,78),...O(m(e,33,15,10),1,3,[40,13],{group:t,on:[0,1]})],agent:e=>[K(e),c(m(e,24,26,5),[30,20,16],{tone:"paper",key:!0}),c(m(e,13,20,23),[52,30,38],{r:10,cut:"front",tone:"paper",key:!0,marks:[{rect:[7,9,38,21,7],fill:"accent"},{circle:[18,20,3.4],fill:"paper"},{circle:[34,20,3.4],fill:"paper"}]}),c(m(e,37,33,61),[4,4,9],{round:!0,tone:"accent"}),{at:m(e,33,29,69),size:[12,12,12],ball:!0,tone:"accent",key:!0}],meeting:(e,t)=>[...ee(m(e,4,6),76,76),...O(m(e,11,15,8),4,3,[12,12],{gap:4.6,group:t,on:[5],tick:!1}),...Y(m(e,0,46),.95),...Y(m(e,52,48),.95,!0)],mail:e=>[K(e),c(m(e,6,16,9),[66,7,46],{cut:"front",r:5,tone:"tint",key:!0}),c(m(e,2,38,7),[70,8,48],{cut:"front",r:5,key:!0,marks:[{line:[[3,44],[35,19],[67,44]],bold:!0},{line:[[4,5],[25,26]]},{line:[[66,5],[45,26]]}]})],bridge:e=>[K(e),...[0,44].flatMap((t,r)=>[c(m(e,t+4,22,5),[26,28,20],{key:!0,on:r===1,marks:[{on:"front",circle:[8,10,2.4],fill:"accent"},{on:"front",line:[[14,10],[21,10]],bold:!0}]}),c(m(e,t+11,30,25),[12,12,22],{round:!0,tone:"accent"})]),c(m(e,11,31,47),[56,10,9],{cut:"front",r:4,tone:"paper",key:!0})],broadcast:(e,t)=>[...Ne(m(e,4,24),38,76),...O(m(e,10,31,16),1,3,[26,13],{group:t,on:[0],tick:!1}),...ue(m(e,46,40,34),40,34,2),...ue(m(e,40,8,48),42,34,2,"tint")],lock:e=>[K(e),Ye(m(e,19,32,34),40,13,{tone:"tint"}),c(m(e,11,28,5),[56,18,46],{cut:"front",r:8,key:!0,marks:[{circle:[28,26,6.5],fill:"accent"},{line:[[28,20],[28,11]],bold:!0}]})],metrics:e=>[K(e),...Oe(m(e,7,8,5),[20,34,48,66],12,5,[3]),...Q(m(e,7,34,5),4,2,[12,13],{gap:5,height:4,on:[2]})],tools:(e,t)=>[K(e,80,78),...Q(m(e,7,7,5),3,3,[19,18],{gap:4.5,height:10,group:t,on:[4]}),c(m(e,30,30,15),[19,18,9],{r:4,tone:"accent",key:!0})],billing:e=>[K(e),...ge(m(e,6,6,5),6,30),...ge(m(e,42,10,5),3,28),c(m(e,16,44,5),[54,24,5],{r:4,key:!0,marks:[{rect:[5,5,10,8,2],fill:"accent"},{line:[[21,9],[47,9]],bold:!0},{line:[[21,16],[38,16]]}]})],shield:e=>[K(e),...Ue(m(e,11,32,7),56,70)],talk:e=>[...Y(m(e,6,40),1.05),...Y(m(e,54,6),1.05,!0),...ue(m(e,0,18,46),46,36,2),...ue(m(e,34,52,26),46,36,2,"tint")],people:e=>[c(m(e,20,18),[40,38,13],{round:!0,tone:"tint"}),...[[0,6],[54,0],[58,44],[8,50]].flatMap(([t,r],n)=>Y(m(e,t,r),.9,n===1)),...ce(m(e,30,26,13),20,22,1,0)],path:e=>[0,1,2,3].flatMap(t=>[c(m(e,t*19,14),[19,46,9+t*13],{r:2,tone:t===3?"paper":"tint",key:!0})]).concat(Y(m(e,57,26,48),.85,!0)),gallery:e=>[...ee(m(e,0,12),82,82),c(m(e,7,21,34),[38,3,26],{cut:"front",r:3,tone:"tint",key:!0,marks:[{line:[[4,5],[14,17],[21,9],[27,14],[34,5]],bold:!0}]}),...O(m(e,50,21,34),1,2,[25,10],{gap:6,tick:!1}),...O(m(e,7,21,8),3,1,[20,19],{gap:4,on:[1]})],network:e=>{let t=[[31,6,30],[2,46,18],[58,44,18]];return[K(e),...t.flatMap(([r,n,o],l)=>[c(m(e,r+7,n+7,5),[6,6,o],{round:!0,tone:"accent"}),{at:m(e,r,n,5+o),size:[20,20,20],ball:!0,tone:l?"tint":"paper",key:!0}]),...ge(m(e,27,36,5),2,24)]}};var gr={1:[[20,22,0]],2:[[16,98,0],[124,14,0]],3:[[16,14,0],[14,104,0],[124,12,0]],4:[[16,14,0],[14,104,0],[124,12,0],[126,106,0]]},br={2:[[[56,98,0],[56,50,0],[124,50,0]]],3:[[[100,50,0],[112,50,0],[112,97,0],[166,97,0],[166,126,0]],[[96,144,0],[146,144,0]],[[166,88,0],[166,126,0]]],4:[[[54,104,0],[54,90,0]],[[100,50,0],[124,50,0]],[[166,88,0],[166,106,0]]]};function Ze(e){let t=Math.min(e.length,4),r=e.slice(0,4).map((n,o)=>{let{id:l,device:h}=typeof n=="string"?{id:n,device:n}:n,s=gr[t][o],d=fr[h](s,l),g=Math.max(...d.map(f=>f.at[2]+f.size[2]));return{id:l,solids:d,pin:[s[0]+40,s[1]+34,g+6],float:t===1?1.1:1.6}});return t===1?{parts:[Ce(120,116),...r]}:(t===3&&r.push({id:"hub",solids:[c([146,126,0],[40,36,7],{round:!0,tone:"tint",key:!0}),c([156,134,7],[20,20,9],{round:!0,tone:"accent",key:!0})]}),{parts:[Ce(),...r],flows:br[t]??[]})}var $=Math.PI/4,se=.6,Je=Math.sin(Math.PI/5.4),ke=Math.cos(Math.PI/5.4),X=[480,372],ve=[110,95],Ie=(e,t)=>{let r=Math.cos(t),n=Math.sin(t);return[e[0]*r-e[1]*n,(e[0]*n+e[1]*r)*Je-e[2]*ke]},re=(e,t)=>Ie([e[0]-ve[0],e[1]-ve[1],e[2]],t);function ze(e,t,r,n){if(n)return Array.from({length:28},(h,s)=>{let d=s/28*Math.PI*2;return[e/2+Math.cos(d)*e/2,t/2+Math.sin(d)*t/2]});let o=Math.min(r,e/2,t/2);if(o<=0)return[[0,0],[e,0],[e,t],[0,t]];let l=(h,s,d)=>[0,1,2,3,4].map(g=>{let f=d+g/4*(Math.PI/2);return[h+Math.cos(f)*o,s+Math.sin(f)*o]});return[...l(o,o,Math.PI),...l(e-o,o,-Math.PI/2),...l(e-o,t-o,0),...l(o,t-o,Math.PI/2)]}var ne=e=>String(Math.round(e*10)/10),te=(e,t=!0)=>e.length?`M${e.map(r=>`${ne(r[0])} ${ne(r[1])}`).join("L")}${t?"Z":""}`:"";function Me(e,t){let[r,n,o]=e.size,l=e.cut??"top",[h,s,d]=e.at;if(e.ball){let p=re([h+r/2,s+n/2,d+o/2],t),x=(q,P,E,ae=0,Z=0)=>Array.from({length:25},(pe,me)=>{let G=P+(E-P)*me/24;return[p[0]+ae+Math.cos(G)*q,p[1]+Z+Math.sin(G)*q]}),M=r/2,F=[...x(M,-.9,2.2),...x(M*.98,2.2,-.9,-M*.34,-M*.2)];return{paths:[[`iso-cap iso-${e.tone??"paper"}`,te(x(M,0,Math.PI*2))],[`iso-right iso-${e.tone??"paper"}`,te(F)],["iso-edge",te(x(M,0,Math.PI*2))]],centre:p}}let[g,f,V]=l==="top"?[r,n,o]:l==="front"?[r,o,n]:[n,o,r],C=(p,x,M)=>l==="top"?[h+p,s+x,d+M]:l==="front"?[h+p,s+M,d+x]:[h+M,s+n-p,d+x],y=(p,x,M)=>re(C(p,x,M),t),A=e.poly?e.poly.map(p=>[p[0]*g,p[1]*f]):ze(g,f,e.r??0,e.round??!1),S=[Math.sin(t)*ke,Math.cos(t)*ke,Je],j={left:"",right:"",up:""},T=A.map((p,x)=>{let M=A[(x+1)%A.length],[F,q]=[M[1]-p[1],p[0]-M[0]],P=C(0,0,0),E=C(F,q,0).map((Z,pe)=>Z-P[pe]),ae=E[0]*S[0]+E[1]*S[1]+E[2]*S[2]>1e-6;if(ae){let Z=E[2]>Math.abs(E[0])+Math.abs(E[1])?"up":E[0]>E[1]?"right":"left";j[Z]+=te([y(p[0],p[1],0),y(M[0],M[1],0),y(M[0],M[1],V),y(p[0],p[1],V)])}return ae}),U="";A.forEach((p,x)=>{let M=T[(x+A.length-1)%A.length];T[x]&&(U+=te([y(p[0],p[1],0),y(...A[(x+1)%A.length],0)],!1)),(M!==T[x]||T[x]&&!e.r&&!e.round)&&(U+=te([y(p[0],p[1],0),y(p[0],p[1],V)],!1))});let B=e.tone??"paper",ie=[[`iso-left iso-${B}`,j.left],[`iso-right iso-${B}`,j.right],[`iso-up iso-${B}`,j.up],["iso-edge",U],[`iso-cap iso-${B}`,te(A.map(p=>y(p[0],p[1],V)))]];for(let p of e.marks??[]){let x=p.on??l,M=(P,E)=>re(x==="top"?[h+P,s+E,d+o]:x==="front"?[h+P,s+n,d+E]:[h+r,s+n-P,d+E],t),F=p.line?p.line:p.circle?ze(p.circle[2]*2,p.circle[2]*2,0,!0).map(P=>[P[0]+p.circle[0]-p.circle[2],P[1]+p.circle[1]-p.circle[2]]):p.rect?ze(p.rect[2],p.rect[3],p.rect[4]??0,!1).map(P=>[P[0]+p.rect[0],P[1]+p.rect[1]]):[],q=["iso-mark",p.fill&&`iso-fill-${p.fill}`,p.bold&&"iso-bold",p.dash&&"iso-dash",p.when&&"iso-when-on"];ie.push([q.filter(Boolean).join(" "),te(F.map(P=>M(P[0],P[1])),!p.line)])}return{paths:ie.filter(([,p])=>p),centre:re([h+r/2,s+n/2,d+o/2],t)}}function yr(e){let t=(s,d)=>s.at[2]>=d.at[2]+d.size[2]-.01?!0:d.at[2]>=s.at[2]+s.size[2]-.01?!1:s.at[0]>=d.at[0]+d.size[0]-.01?!0:d.at[0]>=s.at[0]+s.size[0]-.01?!1:s.at[1]>=d.at[1]+d.size[1]-.01,r=new Set,n=new Set,o=[],l=(s,d)=>{let g=y=>{let A=[],S=[];for(let j of[0,1])for(let T of[0,1])for(let U of[0,1]){let B=re([y.at[0]+j*y.size[0],y.at[1]+T*y.size[1],y.at[2]+U*y.size[2]],$);A.push(B[0]),S.push(B[1])}return[Math.min(...A),Math.max(...A),Math.min(...S),Math.max(...S)]},[f,V]=[g(s),g(d)],C=24;return f[0]<V[1]+C&&V[0]<f[1]+C&&f[2]<V[3]+C&&V[2]<f[3]+C},h=s=>{r.has(s)||n.has(s)||(n.add(s),e.forEach((d,g)=>{s!==g&&l(e[s],d)&&t(e[s],d)&&h(g)}),n.delete(s),r.add(s),o.push(s))};return e.forEach((s,d)=>h(d)),o}function et(e){let t=e.parts.flatMap((g,f)=>g.solids.map(V=>({solid:V,part:f}))),r=yr(t.map(g=>g.solid)).map(g=>t[g]),[n,o,l,h]=[1/0,-1/0,1/0,-1/0];for(let g of[$-se,$,$+se])for(let{solid:f}of t)for(let V of[0,1])for(let C of[0,1])for(let y of[0,1]){let A=re([f.at[0]+V*f.size[0],f.at[1]+C*f.size[1],f.at[2]+y*f.size[2]],g);n=Math.min(n,A[0]),o=Math.max(o,A[0]),l=Math.min(l,A[1]),h=Math.max(h,A[1])}let s=Math.min((X[0]-16)/(o-n),(X[1]-40)/(h-l)),d=[X[0]/2-(n+o)/2*s,X[1]/2+10-(l+h)/2*s];return{sorted:r,scale:s,move:d}}function He(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}function tt(e){let{sorted:t,scale:r,move:n}=et(e),o=t.map(({solid:l,part:h},s)=>{let d=Me(l,$).paths.map(([g,f])=>`<path class="${He(g)}" d="${He(f)}"/>`).join("");return`<g class="iso-piece" data-i="${s}" data-part="${He(e.parts[h].id)}"${l.key?' data-key=""':""}${l.on?' data-on=""':""}>${d}</g>`});return`<g class="iso-world" transform="translate(${ne(n[0])} ${ne(n[1])}) scale(${Math.round(r*1e3)/1e3})">${o[0]??""}<g class="iso-flows"></g>${o.slice(1).join("")}</g>`}var Mr=42,kr=2e4,vr=()=>document.body.hasAttribute("data-scroll-locked")||document.querySelector("dialog[open]")!==null;function rt(e,t,r={}){let{sorted:n,scale:o,move:l}=et(t),h=[...e.querySelectorAll(".iso-piece")],s=e.querySelector(".iso-flows"),d=matchMedia("(prefers-reduced-motion: reduce)"),g=$,f=$,V=0,C=null,y=null,A=null,S=null,j=0,T=0,U=0,B=0,ie=0,p=!0,x=n.map(({solid:i})=>Me(i,$).centre),M=n.map((i,u)=>d.matches?0:14+u%5*5),F=n.map(()=>0),q=n.map(()=>0),P=(t.flows??[]).flatMap((i,u)=>[0,.5].map(b=>{let H=document.createElementNS("http://www.w3.org/2000/svg","g");H.setAttribute("class","iso-cube"),s?.append(H);let D=i.slice(1).map((I,oe)=>Math.hypot(I[0]-i[oe][0],I[1]-i[oe][1],I[2]-i[oe][2]));return{g:H,route:i,lengths:D,total:D.reduce((I,oe)=>I+oe,0),offset:b+u*.17}})),E=(i,u)=>{for(u.forEach(([b,H],D)=>{let I=i.children[D];I||(I=document.createElementNS("http://www.w3.org/2000/svg","path"),i.append(I)),I.getAttribute("class")!==b&&I.setAttribute("class",b),I.setAttribute("d",H)});i.children.length>u.length;)i.lastElementChild.remove()},ae=()=>{n.forEach(({solid:i},u)=>{let b=Me(i,g);x[u]=b.centre,h[u]&&E(h[u],b.paths)});for(let i of P)E(i.g,Me({at:[ve[0]-3.5,ve[1]-3.5,0],size:[7,7,7],tone:"accent"},g).paths)},Z=()=>{for(let i of t.parts){let u=r.pins?.get(i.id);if(!u)continue;let b=i.solids[0],H=re(i.pin??[b.at[0]+b.size[0]/2,b.at[1]+b.size[1]/2,b.at[2]+b.size[2]],g);u.style.left=`${(H[0]*o+l[0])/X[0]*100}%`,u.style.top=`${(H[1]*o+l[1])/X[1]*100}%`}},pe=i=>{j=0;let u=Math.min(.034,T?(i-T)/1e3:.016);ie||=i+kr;let b=!d.matches&&i<ie&&(P.length>0||t.parts.some(z=>z.float)),H=b&&!vr();H&&T&&(B+=Math.min(100,i-T)),T=i;let D=d.matches;S||(f+=($-f)*Math.min(1,u*.9)),D?g=f:(V+=((f-g)*90-V*15)*u,g+=V*u);let I=Math.abs(f-g)>5e-4||Math.abs($-f)>.002;(I||S)&&ae(),Z();let oe=y??A;n.forEach(({solid:z,part:J},L)=>{let _=t.parts[J],W=_.id===oe&&L>0?7:0;if(z.key&&C){let qe=x[L],dr=((qe[0]-C[0])**2+(qe[1]-C[1])**2)*o*o;W+=13*Math.exp(-dr/1500)}_.float&&!D&&(W+=Math.sin(B/1100+J*1.7)*_.float),q[L]=q[L]*Math.exp(-u*9),W-=q[L],D?M[L]=W:(F[L]=F[L]+((W-M[L])*170-F[L]*17)*u,M[L]=M[L]+F[L]*u);let le=H?_.float??0:0;(Math.abs(F[L])>.05+le*1.3||Math.abs(W-M[L])>.05+le*.3)&&(I=!0);let de=z.key&&z.cut==="front"?Ie([0,1,0],g):z.key&&z.cut==="side"?Ie([1,0,0],g):[0,-ke],fe=Math.max(M[L],z.key?-2.5:-5);h[L]?.setAttribute("transform",`translate(${ne(de[0]*fe)} ${ne(de[1]*fe)})`)});for(let z of P){let J=((D?.4:B/5200)+z.offset)%1;z.g.setAttribute("opacity",String(Math.min(1,J*8,(1-J)*8))),J*=z.total;let L=Math.max(0,z.lengths.findIndex(fe=>(J-=fe)<=0)),[_,W]=[z.route[L],z.route[L+1]],le=1+J/z.lengths[L],de=re([_[0]+(W[0]-_[0])*le,_[1]+(W[1]-_[1])*le,_[2]+(W[2]-_[2])*le],g);z.g.setAttribute("transform",`translate(${ne(de[0])} ${ne(de[1])})`)}!p||document.hidden?T=0:I||S?j=requestAnimationFrame(pe):b?U=window.setTimeout(me,H?Mr:400):T=0},me=()=>{clearTimeout(U),U=0,j||(j=requestAnimationFrame(pe))},G=()=>{ie=0,me()},ir=i=>{let u=e.getBoundingClientRect(),b=Math.min(u.width/X[0],u.height/X[1])||1,H=u.left+(u.width-X[0]*b)/2,D=u.top+(u.height-X[1]*b)/2;return[((i.clientX-H)/b-l[0])/o,((i.clientY-D)/b-l[1])/o]},$e=i=>i.target?.closest(".iso-piece")??null,Ge=i=>{if(i!==y){y=i,e.dataset.part=i??"";for(let u of h)u.toggleAttribute("data-near",i!==null&&u.dataset.part===i);r.onHover?.(i)}},lr=i=>{if(C=ir(i),S){let u=i.clientX-S.x;!S.moved&&Math.abs(u)>5&&(S.moved=!0,e.setPointerCapture(S.id),e.dataset.turning=""),S.moved&&(f=Math.max($-se,Math.min($+se,S.from-u/190)))}else{let u=$e(i);Ge(u&&Number(u.dataset.i)>0?u.dataset.part:null)}G()},sr=i=>{i.button||(S={x:i.clientX,from:f,moved:!1,id:i.pointerId},G())},De=i=>{let u=S;if(S=null,delete e.dataset.turning,u&&!u.moved&&i.type==="pointerup"){let b=$e(i);b&&pr(Number(b.dataset.i))}i.pointerType!=="mouse"&&je(),G()},je=()=>{S?.moved||(C=null,Ge(null),G())},pr=i=>{let u=n[i];if(!(!u||i===0)){if(q[i]=16,u.solid.key){let b=!h[i].hasAttribute("data-on");u.solid.group&&n.forEach(({solid:H},D)=>H.group===u.solid.group&&h[D].removeAttribute("data-on")),h[i].toggleAttribute("data-on",b)}r.onPress?.(t.parts[u.part].id)}},Be=typeof IntersectionObserver>"u"?null:new IntersectionObserver(([i])=>{p=i?.isIntersecting??!0,p&&G()});Be?.observe(e);let Fe=[[e,"pointermove",lr],[e,"pointerdown",sr],[e,"pointerup",De],[e,"pointercancel",De],[e,"pointerleave",je],[document,"visibilitychange",G],[d,"change",G]];for(let[i,u,b]of Fe)i.addEventListener(u,b);return ae(),Z(),e.dataset.live="",G(),{focus(i){A=i;for(let u of h)u.toggleAttribute("data-near",i!==null&&u.dataset.part===i);G()},turn(i){f=Math.max($-se,Math.min($+se,f+i)),G()},destroy(){cancelAnimationFrame(j),clearTimeout(U),Be?.disconnect();for(let[i,u,b]of Fe)i.removeEventListener(u,b);s?.replaceChildren(),delete e.dataset.live}}}var nt='<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',at='<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',xe='<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',ot='<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',ct='<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',it='<path d="M16 2v3"/><path d="M17 15.5v1.7l1 .625"/><path d="M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935"/><path d="M3 9h9.873"/><path d="M8 2v3"/><circle cx="17" cy="17" r="5"/>',lt='<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',st='<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',pt='<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',dt='<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',ut='<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',ht='<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',mt='<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',we='<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',ft='<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',gt='<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',bt='<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',yt='<circle cx="5" cy="6" r="3"/><path d="M12 6h5a2 2 0 0 1 2 2v7"/><path d="m15 9-3-3 3-3"/><circle cx="19" cy="18" r="3"/><path d="M12 18H7a2 2 0 0 1-2-2V9"/><path d="m9 15 3 3-3 3"/>',Mt='<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',kt='<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',vt='<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',xt='<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',wt='<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11"/>',Se='<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',St='<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',Vt='<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',Ve='<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',At='<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>',Pt='<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',Ae='<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',Lt='<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',Ct='<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',Et='<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',zt='<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',Ht='<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',It='<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',Rt='<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',Tt='<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',$t='<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',Gt='<path d="M13 21h8"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',Dt='<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',Pe='<path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/>',Le='<path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15"/><circle cx="18" cy="19" r="3"/><circle cx="6" cy="5" r="3"/>',jt='<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>',Bt='<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',Ft='<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',qt='<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',_t='<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',Ot='<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',Nt='<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',Ut='<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',Wt='<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',Kt='<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',Xt='<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>',Qt='<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',Yt='<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',Zt='<path d="M2 21a8 8 0 0 1 13.292-6"/><circle cx="10" cy="8" r="5"/><path d="M19 16v6"/><path d="M22 19h-6"/>',Jt='<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',er='<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',tr='<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>';var xr=[["webhook|وب‌هوک|api|integration|connect|یکپارچه|اتصال",Pe,"bridge"],["api key|token|password|کلید|رمز|passkey",Se,"lock"],["delete|erase|remove|حذف|پاک کردن",Kt,"lock"],["privacy|anonym|consent|حریم|ناشناس|رضایت",_t,"shield"],["risk|dispute|conflict|leak|integrity|fraud|takedown|خطر|ریسک|اختلاف|تعارض|تقلب|تخلف",qt,"shield"],["compare|differ|versus|change|مقایسه|تفاوت|تغییر",yt,"review"],["invit|دعوت",Zt,"mail"],["how|guide|help|support|راهنما|چطور|چگونه|پشتیبانی|کمک",At,"review"],["suggest|advis|assistant|copilot|refin|ai|پیشنهاد هوش|دستیار|هوش مصنوعی|مشاور هوش",Nt,"agent"],["agent|automation|workflow|خودکار|گردش",xe,"agent"],["interview|rehears|practice|star|مصاحبه|تمرین",Rt,"talk"],["transcript|recording|video|متن گفت|ضبط|ویدیو",er,"talk"],["question|سؤال|سوال|پرسش",Ht,"talk"],["reminder|notification|notice|alert|یادآور|اعلان|هشدار",at,"broadcast"],["free time|availab|slot|booking|session|meeting|زمان‌های آزاد|زمان آزاد|نوبت|رزرو|جلسه",it,"meeting"],["calendar|closure|day off|days off|event|week|month|holiday|تقویم|تعطیل|رویداد|هفته|ماه",lt,"meeting"],["history|earlier|previous|version|recent|activity|سابقه|تاریخچه|قبلی|نسخه|اخیر|فعالیت",kt,"review"],["pending|waiting|deadline|request|انتظار|مهلت|درخواست",vt,"review"],["reward|bonus|پاداش|هدیه",bt,"billing"],["plan and usage|billing|invoice|wallet|payment|income|صورت‌حساب|صورتحساب|کیف پول|پرداخت|درآمد",tr,"billing"],["salary|pay|price|cost|budget|money|حقوق ماه|دستمزد|حقوق‌ها|دریافتی|قیمت|هزینه|بودجه",nt,"billing"],["tax|insurance|مالیات|بیمه",Dt,"billing"],["contract|clause|law|legal|policy|policies|terms|قرارداد|ماده|بند|قانون|وکیل|وکلا|شرایط|سیاست",jt,"lock"],["template|design|theme|photo|قالب|طرح|پوسته|عکس",$t,"gallery"],["credential|badge|certificate|verif|گواهی|نشان|اعتبار|مدرک|مدارک|استعلام",dt,"shield"],["score|rating|review|feedback|امتیاز|نظر|بازخورد",Ut,"metrics"],["strength|weak|skill|competenc|مهارت|توانایی|نقاط قوت|شایستگی",Xt,"tools"],["assessment|exam|test|ارزیابی|آزمون",gt,"tools"],["course|learn|resource|lesson|دوره|آموزش|یادگیری|منابع|منبع",Mt,"path"],["goal|target|هدف",Wt,"path"],["milestone|roadmap|path|onboarding|step|مسیر|نقشه|گام|مرحله|مراحل",Le,"path"],["task|to do|checklist|check|کارها|وظیفه|وظایف|چک‌لیست|بررسی",Lt,"tools"],["statistic|distribution|report|trend|load|median|metric|index|آمار|گزارش|توزیع|روند|شاخص|نمودار",st,"metrics"],["letter|mail|e-mail|message|نامه|ایمیل|پیام|مکاتبه",Ct,"mail"],["conversation|chat|reply|replies|گفت‌وگو|گفتگو|پاسخ",It,"talk"],["channel|campaign|publish|publication|program|share|کانال|کمپین|انتشار|اشتراک",zt,"broadcast"],["link|address|embed|پیوند|لینک|نشانی",Ae,"bridge"],["import|upload|csv|file|ورود اطلاعات|بارگذاری|فایل|پرونده",Qt,"review"],["pool|package|kit|bank|استخر|بسته|بانک",Tt,"search"],["company|employer|organi[sz]ation|branch|شرکت|سازمان|کارفرما|شعبه|شعب",ct,"network"],["referr|mentor|member|team|people|guest|candidate|applicant|معرف|منتور|عضو|اعضا|تیم|افراد|مهمان|متقاضی|نامزد|همکار",Jt,"people"],["role|job|opening|posting|vacanc|position|lane|نقش|شغل|آگهی|فرصت|موقعیت|سمت",ot,"board"],["about|profile|account|نمایه|حساب|درباره|پروفایل",Yt,"people"],["resume|résumé|cv|document|note|رزومه|سند|یادداشت",we,"review"],["city|cities|location|شهر|محل",Et,"network"],["search|find|جست‌وجو|جستجو|یافتن|پیدا",Bt,"search"],["filter|threshold|criteria|limit|معیار|فیلتر|محدودیت|آستانه",Ot,"tools"],["setting|preference|تنظیم",Ft,"tools"],["decision|approv|تصمیم|تأیید|تایید",pt,"review"],["status|result|summary|وضعیت|نتیجه|خلاصه",ut,"metrics"],["saved|inbox|received|ذخیره|دریافت‌شده|صندوق",wt,"board"],["data|داده",mt,"metrics"],["write|edit|draft|نوشتن|ویرایش|پیش‌نویس",Gt,"review"],["time|hour|زمان|ساعت",ht,"meeting"],["image|gallery|portfolio|تصویر|نمونه‌کار",xt,"gallery"],["section|part|field|بخش|قسمت|ستون",Vt,"board"],["improve|idea|better|بهتر|بهبود|ایده",Pt,"agent"],["start|new|شروع|تازه|جدید",ft,"path"],["government|court|کانون|دادگاه|اداره",St,"lock"],["product|feature|محصول|امکانات",Ve,"tools"]],rr=e=>e.toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/\s+/g," ").trim(),wr=xr.map(([e,t,r])=>({icon:t,device:r,test:new RegExp(`(?<![\\p{L}\\u200c])(?:${e.split("|").map(n=>/^[a-z]{1,3}$/.test(n)?`${n}s?(?!\\p{L})`:n).join("|")})`,"u")})),Re=new Map;function nr(e){let t=rr(e).slice(0,80),r=Re.get(t);return r===void 0&&(r=wr.find(n=>n.test.test(t))??null,Re.size<500&&Re.set(t,r)),r}var ar=e=>nr(e)?.icon??null,or=e=>Qe(rr(e).slice(0,100))??nr(e)?.device??null;var Sr={handbook:we,api:Pe,features:Ve,workflows:Le,tools:xe,events:Ae,scopes:Se};function cr(e){if(!e)return null;let t=document.createElement("span");return t.className="sign",t.setAttribute("aria-hidden","true"),t.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${e}</svg>`,t}var Te=new WeakMap;function Vr(e){for(let t of e.querySelectorAll("svg[data-reference-art]"))Te.get(t)?.destroy(),Te.delete(t)}function Ar(e,t){let r=or(e)??t;if(!r)return null;let n=document.createElementNS("http://www.w3.org/2000/svg","svg");n.setAttribute("class","iso-scene"),n.setAttribute("viewBox","0 0 480 372"),n.setAttribute("aria-hidden","true");let o=Ze([{id:r,device:r}]);return n.innerHTML=tt(o),n.dataset.referenceArt=r,requestAnimationFrame(()=>{n.isConnected&&Te.set(n,rt(n,o))}),n}window.ResanaArt={release:Vr,section:e=>cr(Sr[e]??null),topic:e=>cr(ar(e)),drawing:Ar};})();

;

(()=>{var Se=(e=220,t=190)=>({id:"floor",solids:[{at:[0,0,-12],size:[e,t,12],r:16,tone:"paper",marks:[{rect:[12,12,e-24,t-24,10],dash:!0}]}]}),Ge=(e,t,r,n,o,s)=>Array.from({length:n},(u,p)=>({on:s,line:[[e,t-p*o],[e+r*(p===n-1?.55:p%2?.85:1),t-p*o]],bold:!0})),ee=([e,t,r],n,o,s=0)=>[{at:[e,t,r],size:[n,9,o],cut:"front",r:7,marks:[{rect:[.5,o-17,n-1,16.5,6],fill:"accent"},{circle:[10,o-8.5,2],fill:"paper"},{circle:[18,o-8.5,2],fill:"paper"},...Ge(12,o-30,n-24,s,11,"front")]}],O=([e,t,r],n,o,[s,u],p={})=>{let{gap:i=5,on:m=[],group:g,tick:x=!0}=p;return Array.from({length:n*o},(C,y)=>({at:[e+y%n*(s+i),t,r+(o-1-Math.floor(y/n))*(u+i)],size:[s,3,u],cut:"front",r:3,tone:"tint",key:!0,...g?{group:g}:{},on:m.includes(y),marks:x?[{line:[[s*.3,u*.5],[s*.45,u*.3],[s*.72,u*.72]],when:"on",bold:!0}]:[]}))},Q=([e,t,r],n,o,[s,u],p={})=>{let{gap:i=6,on:m=[],group:g,height:x=6}=p;return Array.from({length:n*o},(C,y)=>({at:[e+y%n*(s+i),t+Math.floor(y/n)*(u+i),r],size:[s,u,x],r:4,tone:"tint",key:!0,...g?{group:g}:{},on:m.includes(y)}))},ce=([e,t,r],n,o,s=1,u=4)=>Array.from({length:s},(p,i)=>({at:[e+i%2*3,t+i%3*2,r+i*5],size:[n,o,4],r:4,key:!0,marks:i===s-1?[{circle:[13,14,6],fill:"tint"},{line:[[25,11],[n-10,11]],bold:!0},{line:[[25,18],[n-22,18]]},...Array.from({length:u},(m,g)=>({line:[[8,31+g*8],[n-(g%2?20:9),31+g*8]]}))]:[]})),Y=([e,t,r],n=1,o=!1)=>[{at:[e,t,r],size:[22*n,22*n,4],round:!0,tone:"accent"},{at:[e+3.5*n,t+3.5*n,r+4],size:[15*n,15*n,19*n],round:!0,tone:"paper",key:!0,on:o},{at:[e+2*n,t+2*n,r+4+19*n],size:[18*n,18*n,18*n],ball:!0,tone:"tint"}],he=([e,t,r],n,o,s=3,u="paper")=>[{at:[e,t,r],size:[n,8,o],cut:"front",tone:u,poly:[[.04,.24],[.16,.24],[.18,0],[.36,.24],[.96,.24],[1,.3],[1,.94],[.96,1],[.04,1],[0,.94],[0,.3]],marks:Ge(n*.13,o*.8,n*.72,s,o*.17,"front")}],qe=([e,t,r],n,o=13,s=6,u=[])=>n.map((p,i)=>({at:[e+i*(o+s),t,r],size:[o,o,p],r:2,tone:"tint",key:!0,on:u.includes(i)})),be=([e,t,r],n,o=26)=>Array.from({length:n},(s,u)=>({at:[e,t,r+u*6],size:[o,o,5],round:!0,key:!0,marks:u===n-1?[{circle:[o/2,o/2,o/3.4],fill:"tint"}]:[]})),je=([e,t,r],n=40,o=78)=>[{at:[e,t,r],size:[n,7,o],cut:"front",r:7,tone:"accent",marks:[{rect:[4,8,n-8,o-16,3],fill:"paper"}]}],Be=([e,t,r],n=56,o=68,s=!0)=>[{at:[e,t,r],size:[n,9,o],cut:"front",tone:"paper",key:!0,on:s,poly:[[.5,0],[.82,.2],[.97,.45],[1,.86],[.72,.9],[.5,1],[.28,.9],[0,.86],[.03,.45],[.18,.2]],marks:[{line:[[n*.28,o*.52],[n*.45,o*.35],[n*.74,o*.68]],bold:!0}]}],c=(e,t,r={})=>({at:e,size:t,r:4,...r});var a=([e,t,r],n,o,s=0)=>[e+n,t+o,r+s],w=(e,t=5)=>c(e,[80,72,t],{r:10,tone:"tint"}),k=(e,t,r,n=[],o={})=>c(e,[t,6,r],{r:4,cut:"front",marks:n,key:!0,...o}),me=(e,t,r)=>k(e,t,t,r,{round:!0}),T=(e,t,r)=>({circle:[e,t,r],fill:"accent"}),v=(e,t,r,n=!1)=>({line:[[e,t],[e+r,t]],bold:n}),we=(e,t,r)=>({line:[[e,t+r*.5],[e+r*.36,t+r*.12],[e+r,t+r*.92]],bold:!0}),N=(e,t,r,n)=>Array.from({length:n},(o,s)=>v(e,t-s*6,r*(s===n-1?.6:1),s===0)),ye=(e,t)=>[T(e+8,t+11,4),{rect:[e,t,16,6,3],fill:"tint"}],_e=(e,t)=>me(e,t,[{circle:[t*.5,t*.5,t*.41]},{line:[[t*.5,t*.8],[t*.5,t*.5],[t*.72,t*.41]],bold:!0},T(t*.5,t*.5,t*.05)]),Fe=(e,t)=>[k(e,65,62,[{rect:[2,46,61,14,3],fill:"accent"}],{key:!1}),...[11,46].map(r=>k(a(e,r,2,55),7,14,[],{tone:"tint"})),...O(a(e,6,6,6),4,3,[10,9],{gap:4,group:t,on:[6]})],mr=(e,t,r)=>Array.from({length:t},(n,o)=>c(a(e,o%2*3,0,o*11),[r-o%2*6,40,11],{r:3,key:!0,tone:o%2?"tint":"paper",marks:[{on:"front",line:[[6,5],[r-14,5]],bold:!0},{on:"side",rect:[6,3,19,5,2],fill:"accent"}]})),Me=(e,t,r)=>[c(a(e,0,4),[54,5,3],{r:2,tone:"depth"}),c(a(e,t,0,3),[14,14,9],{round:!0,tone:"paper",key:!0,group:r,on:t>28})],Oe={calendar:(e,t)=>[w(e),...Fe(a(e,7,12,5),t),...Q(a(e,12,40,5),3,1,[14,18],{gap:7,group:t+"-days",on:[1]})],booking:(e,t)=>[w(e),...Fe(a(e,3,4,5),t),c(a(e,33,44,5),[42,16,9],{tone:"depth"}),_e(a(e,32,49,12),44),...Y(a(e,7,38,5),.86)],availability:(e,t)=>[w(e),k(a(e,9,9,5),56,50,[...N(8,37,38,2),v(7,9,40)]),_e(a(e,36,17,21),43),...Me(a(e,11,37,5),6,t),...Me(a(e,11,53,5),33,t)],microphone:e=>[c(a(e,11,11),[57,53,8],{round:!0,tone:"tint",key:!0}),c(a(e,35,32,8),[8,8,17],{round:!0,tone:"accent"}),k(a(e,15,31,23),49,7,[],{tone:"depth"}),...[15,58].map(t=>k(a(e,t,32,25),6,28,[],{tone:"tint"})),c(a(e,24,22,32),[31,25,49],{cut:"front",r:15,key:!0,marks:[v(9,37,13,!0),v(6,31,19),v(6,25,19),v(9,19,13),T(15,8,2)]})],camera:e=>[w(e),c(a(e,33,30,5),[16,14,22],{r:3,tone:"depth"}),c(a(e,6,19,25),[64,28,38],{cut:"front",r:7,key:!0,marks:[T(54,28,3),v(46,9,15)]}),c(a(e,12,43,27),[34,14,34],{round:!0,cut:"front",tone:"accent",key:!0,marks:[{circle:[17,17,11],fill:"tint"},T(17,17,6),{circle:[14,21,2],fill:"paper"}]}),c(a(e,45,26,63),[14,13,5],{round:!0,tone:"tint",key:!0})],waveform:(e,t)=>[w(e),k(a(e,2,10,5),76,61,[v(4,29,68),v(5,8,63)]),...[9,15,32,24,40,19,29,11,16].map((r,n)=>k(a(e,7+n*7.6,16,35-r/2),5,r,[],{r:2,group:t,on:n===4})),...Me(a(e,12,42,5),18,t+"-play")],interview:(e,t)=>[...ee(a(e,0,6),80,68),...[0,1].map(r=>k(a(e,6+35*r,15,10),32,34,ye(8,10),{group:t,on:r===0})),c(a(e,14,48),[51,18,9],{r:8,tone:"tint"}),...[0,1,2].map(r=>c(a(e,20+r*15,51,9),[11,11,4],{key:!0,round:!0,on:r===1}))],compare:(e,t)=>[w(e),...[0,1].map(r=>k(a(e,3+36*r,7+15*r,5),38,60,[...N(6,50,24,3),...N(6,19,23,2),{rect:[4,26,30,8,2],fill:r?"accent":"tint"}],{group:t,on:r===1})),c(a(e,14,44,5),[54,20,6],{key:!0,marks:[{line:[[6,10],[12,4],[12,16],[6,10],[47,10],[41,4],[41,16],[47,10]],bold:!0}]})],contract:e=>[...ce(a(e,0,0),47,64,2,3),c(a(e,59,7),[16,16,58],{r:5,tone:"tint",key:!0,marks:[{on:"front",line:[[8,8],[8,48]],bold:!0}]}),c(a(e,57,5,58),[20,20,13],{r:6,tone:"accent",key:!0}),c(a(e,49,39),[28,28,8],{round:!0,tone:"depth"}),c(a(e,51,41,8),[24,24,9],{round:!0,key:!0,marks:[we(6,5,12)]})],balance:e=>[c(a(e,19,11),[42,49,7],{r:7,tone:"depth"}),c(a(e,35,30,7),[9,10,65],{round:!0,tone:"accent"}),k(a(e,5,33,61),70,6,[],{tone:"tint"}),me(a(e,33,39,58),13,[T(6,6,3)]),...[1,50].flatMap(t=>[k(a(e,t+4,34,24),21,36,[{line:[[1,1],[10,34],[19,1]],bold:!0}],{tone:"tint"}),c(a(e,t,21,16),[29,29,9],{r:10,key:!0,marks:[{circle:[14,14,8],fill:"tint"}]})])],calculator:(e,t)=>[w(e),k(a(e,6,7,5),55,70,[{rect:[6,50,43,13,2],fill:"depth"},v(30,56,14,!0)]),...O(a(e,12,13,12),3,3,[11,11],{gap:5,group:t,on:[5],tick:!1}),...[0,1,2].map(r=>c(a(e,49,39,5+r*6),[25,25,6],{round:!0,tone:r===2?"paper":"tint",key:!0}))],receipt:e=>[w(e),c(a(e,10,9,5),[60,41,23],{tone:"tint",key:!0,marks:[{on:"front",line:[[10,11],[50,11]],bold:!0}]}),k(a(e,18,15,28),44,47,[...N(6,40,31,4),v(6,14,32),v(22,7,15,!0)]),c(a(e,22,49,14),[35,21,3],{key:!0,marks:[v(5,7,24),v(5,13,18)]})],identity:e=>[w(e),k(a(e,34,22,5),12,60,[],{tone:"depth"}),k(a(e,3,31,14),74,48,[{rect:[4,6,25,30,3],fill:"tint"},...ye(8,13),...N(35,31,31,3),v(35,9,18,!0),{rect:[29,40,16,4,2],fill:"depth"}]),k(a(e,36,32,56),8,15,[],{tone:"accent"})],campus:(e,t)=>[w(e),c(a(e,8,4,5),[35,34,68],{r:3,tone:"paper"}),...O(a(e,13,38,19),2,4,[10,9],{gap:5,group:t,on:[4],tick:!1}),c(a(e,44,19,5),[28,35,39],{r:3,tone:"tint",key:!0,marks:[{on:"front",rect:[7,0,14,19,1],fill:"accent"},{on:"front",line:[[6,30],[22,30]],bold:!0}]}),...Q(a(e,42,55,5),2,1,[14,10],{gap:3,height:3})],workflow:(e,t)=>[w(e),k(a(e,3,4,5),74,61,[{line:[[17,31],[36,31],[36,46],[58,46]]},{line:[[36,31],[36,15],[58,15]]}]),...[[10,27],[51,43],[51,11]].map(([r,n],o)=>k(a(e,r,10,n),18,18,[o===1?we(4,4,10):T(9,9,3)],{group:t,on:o===1})),...Q(a(e,12,39,5),3,1,[15,17],{group:t+"-task",on:[1]})],controls:(e,t)=>[w(e),...[9,32,53].flatMap((r,n)=>Me(a(e,12,r,5),[4,36,16][n],t)),k(a(e,9,3,5),61,28,[...N(6,19,35,2),T(49,15,5)])],archive:(e,t)=>[w(e),...[0,1,2].map(r=>c(a(e,11,7,5+r*21),[57,r===1?56:40,20],{key:!0,tone:r===1?"paper":"tint",r:4,group:t,on:r===1,marks:[{on:"front",rect:[16,7,25,7,2],fill:"paper"},{on:"front",line:[[21,10],[37,10]],bold:!0}]}))],certificate:e=>[w(e),k(a(e,3,12,5),68,54,[{rect:[4,4,60,46,4]},...N(10,41,47,3),v(9,11,20)]),...[45,59].map(t=>c(a(e,t,29,5),[11,5,22],{cut:"front",tone:"tint",poly:[[0,0],[.5,.28],[1,0],[1,1],[0,1]],key:!0})),me(a(e,40,32,18),34,[{circle:[17,17,13],fill:"tint"},we(9,10,15)])],approval:e=>[w(e),...ce(a(e,8,8,5),49,58,2,3),c(a(e,42,29,16),[33,30,9],{r:5,tone:"accent",key:!0,marks:[{on:"front",line:[[5,4],[28,4]]}]}),c(a(e,46,32,25),[25,24,7],{r:6,tone:"tint"}),c(a(e,51,37,32),[15,15,17],{round:!0}),{at:a(e,46,32,44),size:[25,25,25],tone:"tint",ball:!0,key:!0}],scanner:e=>[w(e),c(a(e,8,12,5),[63,53,13],{r:5,key:!0,marks:[{on:"front",circle:[53,7,3],fill:"accent"},{on:"front",line:[[7,6],[42,6]],bold:!0}]}),k(a(e,8,6,16),63,55,[{rect:[5,5,53,45,4],fill:"tint"}],{tone:"paper"}),c(a(e,16,19,18),[45,39,3],{key:!0,marks:[...ye(5,15),...N(25,28,14,3),v(5,8,34)]}),c(a(e,9,38,22),[59,3,3],{tone:"accent",key:!0})],reward:e=>[c(a(e,10,12),[58,51,38],{tone:"paper",key:!0,marks:[{on:"front",rect:[23,0,12,38],fill:"depth"},{on:"side",rect:[20,0,11,38],fill:"depth"}]}),c(a(e,7,9,38),[64,57,10],{tone:"tint",key:!0,marks:[{rect:[26,0,12,57],fill:"accent"},{rect:[0,22,64,12],fill:"accent"}]}),...[16,38].map(t=>k(a(e,t,31,48),24,17,[{rect:[5,5,14,7,3],fill:"tint"}],{r:8})),c(a(e,33,29,48),[12,13,11],{r:4,tone:"depth",key:!0})],journal:e=>[w(e),...[2,41].flatMap((t,r)=>[c(a(e,t,8,5),[37,56,10],{r:4,tone:"depth"}),c(a(e,t+1,9,15),[35,54,4],{r:3,key:!0,marks:r===0?[v(5,10,24,!0),v(5,17,16),...N(5,43,25,3)]:[{rect:[5,7,25,16,2],fill:"tint"},...N(5,43,24,3)]})]),c(a(e,50,8,20),[8,33,3],{tone:"accent",key:!0,poly:[[0,0],[1,0],[1,1],[.5,.78],[0,1]]})],terminal:(e,t)=>[w(e),...ee(a(e,3,7,5),74,59),k(a(e,9,16,11),62,32,[{line:[[7,23],[16,16],[7,9]],bold:!0},v(20,9,12,!0),v(25,22,26),v(25,16,17)],{tone:"tint"}),...Q(a(e,9,39,5),5,2,[10,9],{gap:3,group:t,on:[3],height:4})],radar:e=>[w(e),c(a(e,29,19,5),[22,24,10],{tone:"depth"}),me(a(e,8,28,10),65,[{circle:[32,32,25]},{circle:[32,32,14]},{line:[[32,7],[32,57]],dash:!0},{line:[[7,32],[57,32]],dash:!0},{line:[[32,32],[48,50]],bold:!0},T(43,46,4),T(24,22,3),T(17,42,2)]),...Q(a(e,13,45,5),3,1,[14,14],{gap:5,height:4,on:[2]})],goal:e=>[w(e),...[16,54].map(t=>k(a(e,t,20,5),7,28,[],{tone:"depth"})),me(a(e,6,23,15),65,[{circle:[32,32,26],fill:"tint"},{circle:[32,32,18],fill:"paper"},T(32,32,10)]),c(a(e,36,29,44),[5,30,6],{r:2,tone:"depth",key:!0}),c(a(e,33,48,39),[12,14,16],{r:3,tone:"tint",key:!0})],learning:e=>[...mr(a(e,4,18),3,61),c(a(e,25,19,34),[37,35,14],{round:!0,tone:"depth"}),c(a(e,6,4,48),[73,64,6],{poly:[[0,.5],[.5,0],[1,.5],[.5,1]],key:!0,marks:[T(36,32,3),v(36,32,36)]}),c(a(e,75,34,20),[3,3,32],{round:!0,tone:"accent"}),c(a(e,72,31,14),[9,9,13],{r:3,tone:"tint",key:!0})],cardfile:(e,t)=>[w(e),...[0,1,2].map(r=>k(a(e,5+r*6,8+r*15,5),54,66-r*10,[...ye(5,24),...N(26,36,23,3),v(6,14,36)],{tone:r===1?"tint":"paper",group:t,on:r===0})),k(a(e,3,56,5),74,21,[{rect:[21,6,32,9,2],fill:"paper"}],{tone:"tint"})],inbox:e=>[w(e),...[0,1].map(t=>k(a(e,8+t*8,10+t*16,5),54,55-t*13,[{line:[[3,49-t*13],[27,31-t*13],[51,49-t*13]],bold:!0}],{tone:t?"tint":"paper"})),...[4,71].map(t=>c(a(e,t,22,5),[6,40,19],{tone:"depth"})),k(a(e,3,60,5),74,22,[v(25,9,24,!0)],{tone:"tint",poly:[[0,0],[1,0],[1,1],[.68,1],[.6,.68],[.4,.68],[.32,1],[0,1]]})],relay:(e,t)=>[w(e),...[0,1,2].map(r=>c(a(e,5,5,5+r*19),[48,35,16],{key:!0,group:t,on:r===1,r:4,marks:[{on:"front",circle:[7,8,2.5],fill:"accent"},{on:"front",line:[[16,8],[38,8]],bold:!0}]})),c(a(e,56,23,5),[16,29,17],{tone:"tint",key:!0}),c(a(e,26,43,6),[33,8,5],{tone:"depth"}),c(a(e,20,44,5),[14,16,12],{key:!0}),...[22,29].map(r=>c(a(e,r,58,9),[3,10,4],{tone:"accent"}))],report:(e,t)=>[w(e),k(a(e,5,6,5),69,63,[...[14,28,42].map(r=>({line:[[6,r],[63,r]],dash:!0})),{line:[[8,12],[24,35],[38,25],[56,50]],bold:!0},T(24,35,3),T(38,25,3),T(56,50,3)]),...[14,25,19,38].map((r,n)=>c(a(e,6+18*n,39,5),[13,17,r],{key:!0,group:t,on:n===3}))]},fr=[["calculator","calculator|calculate|estimator|محاسبه|ماشین حساب|ماشین‌حساب"],["availability","availability|available hours|working hours|free time|time slots|ساعت کاری|ساعت‌های کاری|زمان آزاد|زمان‌های آزاد|بازه‌های آزاد"],["interview","live interview|interview room|مصاحبه زنده|مصاحبهٔ زنده|اتاق مصاحبه"],["compare","compare|comparison|diff|revisions|مقایسه|تفاوت|تغییرات متن"],["microphone","microphone|practice|rehears|voice|podcast|میکروفون|تمرین|صوتی"],["waveform","recording|transcript|audio|playback|رونوشت|صدا|ضبط|پیاده‌سازی صوت"],["camera","video|camera|webcam|ویدیو|ویدئو|دوربین|تماس تصویری"],["booking","booking|reschedule|appointment|reservation|زمان‌بندی|رزرو|نوبت"],["calendar","calendar|days off|holiday|تقویم|تعطیلات"],["receipt","payroll|invoice|receipt|payout|فیش حقوقی|صورتحساب|صورت‌حساب|رسید|تسویه"],["balance","lawyer|legal advice|consultation|dispute|مشاوره حقوقی|وکیل|اختلاف"],["contract","contract|agreement|clause|signature|employment offer|قرارداد|مفاد|امضا|بند قرارداد|پیشنهاد همکاری"],["scanner","scan|ocr|parse a|file upload|اسکن|تشخیص متن|بارگذاری فایل"],["certificate","credential|certificate|badge|گواهی|نشان مهارت|اعتبارنامه"],["cardfile","application file|applicant|candidate|candidates|résumé|resume|پرونده متقاضی|پروندهٔ متقاضی|متقاضی|داوطلب|رزومه"],["identity","profile|identity|account details|پروفایل|نمایه|هویت|مشخصات حساب"],["campus","company|companies|branch|office|employer|شرکت|شعبه|شعب|کارفرما"],["approval","approval|approve|decision|تأیید|تایید|تصمیم"],["reward","reward|incentive|bonus|gift|پاداش|هدیه"],["relay","webhook|connection|integration|connector|وب‌هوک|وب هوک|اتصال|یکپارچه"],["terminal","api reference|developer|endpoint|sandbox|terminal|مرجع api|مستندات api|توسعه‌دهند|محیط اجرا|ترمینال"],["journal","handbook|guide|manual|documentation|راهنما|کتابچه|مستندات"],["workflow","automation|workflow|pipeline|tool calls|گردش کار|گردش‌کار|فرایند|فرآیند|خودکارسازی|فراخوانی ابزار"],["controls","setting|preferences|threshold|criteria|filter|تنظیم|ترجیحات|آستانه|معیار|فیلتر"],["archive","history|archive|audit log|تاریخچه|سابقه|بایگانی|سوابق"],["radar","sources|sourcing|discovery|discover|منابع جذب|جذب نیرو|کشف"],["goal","goal|target|milestone|هدف|نقطه عطف"],["learning","lesson|learning|training|course|آموزش|درس|دوره|یادگیری"],["inbox","inbox|received|outbox|صندوق|پیام‌های دریافتی"],["report","report|analytics|trends|dashboard|گزارش|تحلیل|آمار|داشبورد"]],gr=fr.map(([e,t])=>({device:e,test:new RegExp(`(?<![\\p{L}\\u200c])(?:${t})`,"u")})),Ne=e=>gr.find(({test:t})=>t.test(e))?.device;var f=([e,t,r],n,o,s=0)=>[e+n,t+o,r+s];var X=(e,t=78,r=72)=>c(e,[t,r,5],{r:10,tone:"tint"}),Ue=(e,t,r,n={})=>c(e,[t,7,t],{round:!0,cut:"front",marks:[{circle:[t/2,t/2,r],fill:"paper"}],...n}),Ve={...Oe,board:(e,t)=>[...ee(f(e,0,14),82,84),...O(f(e,7,23,9),3,3,[20,14],{group:t,on:[4]})],search:e=>[X(e),...ce(f(e,8,8,5),46,52,3),c(f(e,57,50,5),[7,7,22],{round:!0,tone:"accent"}),Ue(f(e,41,50,24),40,13,{tone:"accent",key:!0})],review:(e,t)=>[...ce(f(e,0,26),44,48,2),...ee(f(e,26,6),54,78),...O(f(e,33,15,10),1,3,[40,13],{group:t,on:[0,1]})],agent:e=>[X(e),c(f(e,24,26,5),[30,20,16],{tone:"paper",key:!0}),c(f(e,13,20,23),[52,30,38],{r:10,cut:"front",tone:"paper",key:!0,marks:[{rect:[7,9,38,21,7],fill:"accent"},{circle:[18,20,3.4],fill:"paper"},{circle:[34,20,3.4],fill:"paper"}]}),c(f(e,37,33,61),[4,4,9],{round:!0,tone:"accent"}),{at:f(e,33,29,69),size:[12,12,12],ball:!0,tone:"accent",key:!0}],meeting:(e,t)=>[...ee(f(e,4,6),76,76),...O(f(e,11,15,8),4,3,[12,12],{gap:4.6,group:t,on:[5],tick:!1}),...Y(f(e,0,46),.95),...Y(f(e,52,48),.95,!0)],mail:e=>[X(e),c(f(e,6,16,9),[66,7,46],{cut:"front",r:5,tone:"tint",key:!0}),c(f(e,2,38,7),[70,8,48],{cut:"front",r:5,key:!0,marks:[{line:[[3,44],[35,19],[67,44]],bold:!0},{line:[[4,5],[25,26]]},{line:[[66,5],[45,26]]}]})],bridge:e=>[X(e),...[0,44].flatMap((t,r)=>[c(f(e,t+4,22,5),[26,28,20],{key:!0,on:r===1,marks:[{on:"front",circle:[8,10,2.4],fill:"accent"},{on:"front",line:[[14,10],[21,10]],bold:!0}]}),c(f(e,t+11,30,25),[12,12,22],{round:!0,tone:"accent"})]),c(f(e,11,31,47),[56,10,9],{cut:"front",r:4,tone:"paper",key:!0})],broadcast:(e,t)=>[...je(f(e,4,24),38,76),...O(f(e,10,31,16),1,3,[26,13],{group:t,on:[0],tick:!1}),...he(f(e,46,40,34),40,34,2),...he(f(e,40,8,48),42,34,2,"tint")],lock:e=>[X(e),Ue(f(e,19,32,34),40,13,{tone:"tint"}),c(f(e,11,28,5),[56,18,46],{cut:"front",r:8,key:!0,marks:[{circle:[28,26,6.5],fill:"accent"},{line:[[28,20],[28,11]],bold:!0}]})],metrics:e=>[X(e),...qe(f(e,7,8,5),[20,34,48,66],12,5,[3]),...Q(f(e,7,34,5),4,2,[12,13],{gap:5,height:4,on:[2]})],tools:(e,t)=>[X(e,80,78),...Q(f(e,7,7,5),3,3,[19,18],{gap:4.5,height:10,group:t,on:[4]}),c(f(e,30,30,15),[19,18,9],{r:4,tone:"accent",key:!0})],billing:e=>[X(e),...be(f(e,6,6,5),6,30),...be(f(e,42,10,5),3,28),c(f(e,16,44,5),[54,24,5],{r:4,key:!0,marks:[{rect:[5,5,10,8,2],fill:"accent"},{line:[[21,9],[47,9]],bold:!0},{line:[[21,16],[38,16]]}]})],shield:e=>[X(e),...Be(f(e,11,32,7),56,70)],talk:e=>[...Y(f(e,6,40),1.05),...Y(f(e,54,6),1.05,!0),...he(f(e,0,18,46),46,36,2),...he(f(e,34,52,26),46,36,2,"tint")],people:e=>[c(f(e,20,18),[40,38,13],{round:!0,tone:"tint"}),...[[0,6],[54,0],[58,44],[8,50]].flatMap(([t,r],n)=>Y(f(e,t,r),.9,n===1)),...ce(f(e,30,26,13),20,22,1,0)],path:e=>[0,1,2,3].flatMap(t=>[c(f(e,t*19,14),[19,46,9+t*13],{r:2,tone:t===3?"paper":"tint",key:!0})]).concat(Y(f(e,57,26,48),.85,!0)),gallery:e=>[...ee(f(e,0,12),82,82),c(f(e,7,21,34),[38,3,26],{cut:"front",r:3,tone:"tint",key:!0,marks:[{line:[[4,5],[14,17],[21,9],[27,14],[34,5]],bold:!0}]}),...O(f(e,50,21,34),1,2,[25,10],{gap:6,tick:!1}),...O(f(e,7,21,8),3,1,[20,19],{gap:4,on:[1]})],network:e=>{let t=[[31,6,30],[2,46,18],[58,44,18]];return[X(e),...t.flatMap(([r,n,o],s)=>[c(f(e,r+7,n+7,5),[6,6,o],{round:!0,tone:"accent"}),{at:f(e,r,n,5+o),size:[20,20,20],ball:!0,tone:s?"tint":"paper",key:!0}]),...be(f(e,27,36,5),2,24)]}},We={kadr:"board",niroo:"agent",fori:"broadcast",ahanroba:"search",pazira:"review",moaref:"network",tik:"shield",tavan:"tools",shafaf:"billing",vaght:"meeting",sohbat:"talk",tajrobe:"people",jooya:"mail",separ:"lock",masir:"path",jaryan:"bridge",vitrin:"gallery"},br={1:[[20,22,0]],2:[[16,98,0],[124,14,0]],3:[[16,14,0],[14,104,0],[124,12,0]],4:[[16,14,0],[14,104,0],[124,12,0],[126,106,0]]},yr={2:[[[56,98,0],[56,50,0],[124,50,0]]],3:[[[100,50,0],[112,50,0],[112,97,0],[166,97,0],[166,126,0]],[[96,144,0],[146,144,0]],[[166,88,0],[166,126,0]]],4:[[[54,104,0],[54,90,0]],[[100,50,0],[124,50,0]],[[166,88,0],[166,106,0]]]};function Xe(e){let t=Math.min(e.length,4),r=e.slice(0,4).map((n,o)=>{let{id:s,device:u}=typeof n=="string"?{id:n,device:n}:n,p=br[t][o],i=Ve[u](p,s),m=Math.max(...i.map(g=>g.at[2]+g.size[2]));return{id:s,solids:i,pin:[p[0]+40,p[1]+34,m+6],float:t===1?1.1:1.6}});return t===1?{parts:[Se(120,116),...r]}:(t===3&&r.push({id:"hub",solids:[c([146,126,0],[40,36,7],{round:!0,tone:"tint",key:!0}),c([156,134,7],[20,20,9],{round:!0,tone:"accent",key:!0})]}),{parts:[Se(),...r],flows:yr[t]??[]})}var R=Math.PI/4,se=.6,Ke=Math.sin(Math.PI/5.4),ve=Math.cos(Math.PI/5.4),K=[480,372],xe=[110,95],Pe=(e,t)=>{let r=Math.cos(t),n=Math.sin(t);return[e[0]*r-e[1]*n,(e[0]*n+e[1]*r)*Ke-e[2]*ve]},re=(e,t)=>Pe([e[0]-xe[0],e[1]-xe[1],e[2]],t);function Ae(e,t,r,n){if(n)return Array.from({length:28},(u,p)=>{let i=p/28*Math.PI*2;return[e/2+Math.cos(i)*e/2,t/2+Math.sin(i)*t/2]});let o=Math.min(r,e/2,t/2);if(o<=0)return[[0,0],[e,0],[e,t],[0,t]];let s=(u,p,i)=>[0,1,2,3,4].map(m=>{let g=i+m/4*(Math.PI/2);return[u+Math.cos(g)*o,p+Math.sin(g)*o]});return[...s(o,o,Math.PI),...s(e-o,o,-Math.PI/2),...s(e-o,t-o,0),...s(o,t-o,Math.PI/2)]}var ne=e=>String(Math.round(e*10)/10),te=(e,t=!0)=>e.length?`M${e.map(r=>`${ne(r[0])} ${ne(r[1])}`).join("L")}${t?"Z":""}`:"";function ke(e,t){let[r,n,o]=e.size,s=e.cut??"top",[u,p,i]=e.at;if(e.ball){let d=re([u+r/2,p+n/2,i+o/2],t),S=(_,L,E,ae=0,Z=0)=>Array.from({length:25},(de,fe)=>{let D=L+(E-L)*fe/24;return[d[0]+ae+Math.cos(D)*_,d[1]+Z+Math.sin(D)*_]}),M=r/2,B=[...S(M,-.9,2.2),...S(M*.98,2.2,-.9,-M*.34,-M*.2)];return{paths:[[`iso-cap iso-${e.tone??"paper"}`,te(S(M,0,Math.PI*2))],[`iso-right iso-${e.tone??"paper"}`,te(B)],["iso-edge",te(S(M,0,Math.PI*2))]],centre:d}}let[m,g,x]=s==="top"?[r,n,o]:s==="front"?[r,o,n]:[n,o,r],C=(d,S,M)=>s==="top"?[u+d,p+S,i+M]:s==="front"?[u+d,p+M,i+S]:[u+M,p+n-d,i+S],y=(d,S,M)=>re(C(d,S,M),t),A=e.poly?e.poly.map(d=>[d[0]*m,d[1]*g]):Ae(m,g,e.r??0,e.round??!1),V=[Math.sin(t)*ve,Math.cos(t)*ve,Ke],q={left:"",right:"",up:""},$=A.map((d,S)=>{let M=A[(S+1)%A.length],[B,_]=[M[1]-d[1],d[0]-M[0]],L=C(0,0,0),E=C(B,_,0).map((Z,de)=>Z-L[de]),ae=E[0]*V[0]+E[1]*V[1]+E[2]*V[2]>1e-6;if(ae){let Z=E[2]>Math.abs(E[0])+Math.abs(E[1])?"up":E[0]>E[1]?"right":"left";q[Z]+=te([y(d[0],d[1],0),y(M[0],M[1],0),y(M[0],M[1],x),y(d[0],d[1],x)])}return ae}),U="";A.forEach((d,S)=>{let M=$[(S+A.length-1)%A.length];$[S]&&(U+=te([y(d[0],d[1],0),y(...A[(S+1)%A.length],0)],!1)),(M!==$[S]||$[S]&&!e.r&&!e.round)&&(U+=te([y(d[0],d[1],0),y(d[0],d[1],x)],!1))});let j=e.tone??"paper",ie=[[`iso-left iso-${j}`,q.left],[`iso-right iso-${j}`,q.right],[`iso-up iso-${j}`,q.up],["iso-edge",U],[`iso-cap iso-${j}`,te(A.map(d=>y(d[0],d[1],x)))]];for(let d of e.marks??[]){let S=d.on??s,M=(L,E)=>re(S==="top"?[u+L,p+E,i+o]:S==="front"?[u+L,p+n,i+E]:[u+r,p+n-L,i+E],t),B=d.line?d.line:d.circle?Ae(d.circle[2]*2,d.circle[2]*2,0,!0).map(L=>[L[0]+d.circle[0]-d.circle[2],L[1]+d.circle[1]-d.circle[2]]):d.rect?Ae(d.rect[2],d.rect[3],d.rect[4]??0,!1).map(L=>[L[0]+d.rect[0],L[1]+d.rect[1]]):[],_=["iso-mark",d.fill&&`iso-fill-${d.fill}`,d.bold&&"iso-bold",d.dash&&"iso-dash",d.when&&"iso-when-on"];ie.push([_.filter(Boolean).join(" "),te(B.map(L=>M(L[0],L[1])),!d.line)])}return{paths:ie.filter(([,d])=>d),centre:re([u+r/2,p+n/2,i+o/2],t)}}function Mr(e){let t=(p,i)=>p.at[2]>=i.at[2]+i.size[2]-.01?!0:i.at[2]>=p.at[2]+p.size[2]-.01?!1:p.at[0]>=i.at[0]+i.size[0]-.01?!0:i.at[0]>=p.at[0]+p.size[0]-.01?!1:p.at[1]>=i.at[1]+i.size[1]-.01,r=new Set,n=new Set,o=[],s=(p,i)=>{let m=y=>{let A=[],V=[];for(let q of[0,1])for(let $ of[0,1])for(let U of[0,1]){let j=re([y.at[0]+q*y.size[0],y.at[1]+$*y.size[1],y.at[2]+U*y.size[2]],R);A.push(j[0]),V.push(j[1])}return[Math.min(...A),Math.max(...A),Math.min(...V),Math.max(...V)]},[g,x]=[m(p),m(i)],C=24;return g[0]<x[1]+C&&x[0]<g[1]+C&&g[2]<x[3]+C&&x[2]<g[3]+C},u=p=>{r.has(p)||n.has(p)||(n.add(p),e.forEach((i,m)=>{p!==m&&s(e[p],i)&&t(e[p],i)&&u(m)}),n.delete(p),r.add(p),o.push(p))};return e.forEach((p,i)=>u(i)),o}function Qe(e){let t=e.parts.flatMap((m,g)=>m.solids.map(x=>({solid:x,part:g}))),r=Mr(t.map(m=>m.solid)).map(m=>t[m]),[n,o,s,u]=[1/0,-1/0,1/0,-1/0];for(let m of[R-se,R,R+se])for(let{solid:g}of t)for(let x of[0,1])for(let C of[0,1])for(let y of[0,1]){let A=re([g.at[0]+x*g.size[0],g.at[1]+C*g.size[1],g.at[2]+y*g.size[2]],m);n=Math.min(n,A[0]),o=Math.max(o,A[0]),s=Math.min(s,A[1]),u=Math.max(u,A[1])}let p=Math.min((K[0]-16)/(o-n),(K[1]-40)/(u-s)),i=[K[0]/2-(n+o)/2*p,K[1]/2+10-(s+u)/2*p];return{sorted:r,scale:p,move:i}}function Le(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}function Ye(e){let{sorted:t,scale:r,move:n}=Qe(e),o=t.map(({solid:s,part:u},p)=>{let i=ke(s,R).paths.map(([m,g])=>`<path class="${Le(m)}" d="${Le(g)}"/>`).join("");return`<g class="iso-piece" data-i="${p}" data-part="${Le(e.parts[u].id)}"${s.key?' data-key=""':""}${s.on?' data-on=""':""}>${i}</g>`});return`<g class="iso-world" transform="translate(${ne(n[0])} ${ne(n[1])}) scale(${Math.round(r*1e3)/1e3})">${o[0]??""}<g class="iso-flows"></g>${o.slice(1).join("")}</g>`}var kr=42,vr=2e4,xr=()=>document.body.hasAttribute("data-scroll-locked")||document.querySelector("dialog[open]")!==null;function Ze(e,t,r={}){let{sorted:n,scale:o,move:s}=Qe(t),u=[...e.querySelectorAll(".iso-piece")],p=e.querySelector(".iso-flows"),i=matchMedia("(prefers-reduced-motion: reduce)"),m=R,g=R,x=0,C=null,y=null,A=null,V=null,q=0,$=0,U=0,j=0,ie=0,d=!0,S=n.map(({solid:l})=>ke(l,R).centre),M=n.map((l,h)=>i.matches?0:14+h%5*5),B=n.map(()=>0),_=n.map(()=>0),L=(t.flows??[]).flatMap((l,h)=>[0,.5].map(b=>{let z=document.createElementNS("http://www.w3.org/2000/svg","g");z.setAttribute("class","iso-cube"),p?.append(z);let G=l.slice(1).map((I,oe)=>Math.hypot(I[0]-l[oe][0],I[1]-l[oe][1],I[2]-l[oe][2]));return{g:z,route:l,lengths:G,total:G.reduce((I,oe)=>I+oe,0),offset:b+h*.17}})),E=(l,h)=>{for(h.forEach(([b,z],G)=>{let I=l.children[G];I||(I=document.createElementNS("http://www.w3.org/2000/svg","path"),l.append(I)),I.getAttribute("class")!==b&&I.setAttribute("class",b),I.setAttribute("d",z)});l.children.length>h.length;)l.lastElementChild.remove()},ae=()=>{n.forEach(({solid:l},h)=>{let b=ke(l,m);S[h]=b.centre,u[h]&&E(u[h],b.paths)});for(let l of L)E(l.g,ke({at:[xe[0]-3.5,xe[1]-3.5,0],size:[7,7,7],tone:"accent"},m).paths)},Z=()=>{for(let l of t.parts){let h=r.pins?.get(l.id);if(!h)continue;let b=l.solids[0],z=re(l.pin??[b.at[0]+b.size[0]/2,b.at[1]+b.size[1]/2,b.at[2]+b.size[2]],m);h.style.left=`${(z[0]*o+s[0])/K[0]*100}%`,h.style.top=`${(z[1]*o+s[1])/K[1]*100}%`}},de=l=>{q=0;let h=Math.min(.034,$?(l-$)/1e3:.016);ie||=l+vr;let b=!i.matches&&l<ie&&(L.length>0||t.parts.some(H=>H.float)),z=b&&!xr();z&&$&&(j+=Math.min(100,l-$)),$=l;let G=i.matches;V||(g+=(R-g)*Math.min(1,h*.9)),G?m=g:(x+=((g-m)*90-x*15)*h,m+=x*h);let I=Math.abs(g-m)>5e-4||Math.abs(R-g)>.002;(I||V)&&ae(),Z();let oe=y??A;n.forEach(({solid:H,part:J},P)=>{let F=t.parts[J],W=F.id===oe&&P>0?7:0;if(H.key&&C){let De=S[P],hr=((De[0]-C[0])**2+(De[1]-C[1])**2)*o*o;W+=13*Math.exp(-hr/1500)}F.float&&!G&&(W+=Math.sin(j/1100+J*1.7)*F.float),_[P]=_[P]*Math.exp(-h*9),W-=_[P],G?M[P]=W:(B[P]=B[P]+((W-M[P])*170-B[P]*17)*h,M[P]=M[P]+B[P]*h);let le=z?F.float??0:0;(Math.abs(B[P])>.05+le*1.3||Math.abs(W-M[P])>.05+le*.3)&&(I=!0);let ue=H.key&&H.cut==="front"?Pe([0,1,0],m):H.key&&H.cut==="side"?Pe([1,0,0],m):[0,-ve],ge=Math.max(M[P],H.key?-2.5:-5);u[P]?.setAttribute("transform",`translate(${ne(ue[0]*ge)} ${ne(ue[1]*ge)})`)});for(let H of L){let J=((G?.4:j/5200)+H.offset)%1;H.g.setAttribute("opacity",String(Math.min(1,J*8,(1-J)*8))),J*=H.total;let P=Math.max(0,H.lengths.findIndex(ge=>(J-=ge)<=0)),[F,W]=[H.route[P],H.route[P+1]],le=1+J/H.lengths[P],ue=re([F[0]+(W[0]-F[0])*le,F[1]+(W[1]-F[1])*le,F[2]+(W[2]-F[2])*le],m);H.g.setAttribute("transform",`translate(${ne(ue[0])} ${ne(ue[1])})`)}!d||document.hidden?$=0:I||V?q=requestAnimationFrame(de):b?U=window.setTimeout(fe,z?kr:400):$=0},fe=()=>{clearTimeout(U),U=0,q||(q=requestAnimationFrame(de))},D=()=>{ie=0,fe()},sr=l=>{let h=e.getBoundingClientRect(),b=Math.min(h.width/K[0],h.height/K[1])||1,z=h.left+(h.width-K[0]*b)/2,G=h.top+(h.height-K[1]*b)/2;return[((l.clientX-z)/b-s[0])/o,((l.clientY-G)/b-s[1])/o]},He=l=>l.target?.closest(".iso-piece")??null,ze=l=>{if(l!==y){y=l,e.dataset.part=l??"";for(let h of u)h.toggleAttribute("data-near",l!==null&&h.dataset.part===l);r.onHover?.(l)}},pr=l=>{if(C=sr(l),V){let h=l.clientX-V.x;!V.moved&&Math.abs(h)>5&&(V.moved=!0,e.setPointerCapture(V.id),e.dataset.turning=""),V.moved&&(g=Math.max(R-se,Math.min(R+se,V.from-h/190)))}else{let h=He(l);ze(h&&Number(h.dataset.i)>0?h.dataset.part:null)}D()},dr=l=>{l.button||(V={x:l.clientX,from:g,moved:!1,id:l.pointerId},D())},Ie=l=>{let h=V;if(V=null,delete e.dataset.turning,h&&!h.moved&&l.type==="pointerup"){let b=He(l);b&&ur(Number(b.dataset.i))}l.pointerType!=="mouse"&&Te(),D()},Te=()=>{V?.moved||(C=null,ze(null),D())},ur=l=>{let h=n[l];if(!(!h||l===0)){if(_[l]=16,h.solid.key){let b=!u[l].hasAttribute("data-on");h.solid.group&&n.forEach(({solid:z},G)=>z.group===h.solid.group&&u[G].removeAttribute("data-on")),u[l].toggleAttribute("data-on",b)}r.onPress?.(t.parts[h.part].id)}},$e=typeof IntersectionObserver>"u"?null:new IntersectionObserver(([l])=>{d=l?.isIntersecting??!0,d&&D()});$e?.observe(e);let Re=[[e,"pointermove",pr],[e,"pointerdown",dr],[e,"pointerup",Ie],[e,"pointercancel",Ie],[e,"pointerleave",Te],[document,"visibilitychange",D],[i,"change",D]];for(let[l,h,b]of Re)l.addEventListener(h,b);return ae(),Z(),e.dataset.live="",D(),{focus(l){A=l;for(let h of u)h.toggleAttribute("data-near",l!==null&&h.dataset.part===l);D()},turn(l){g=Math.max(R-se,Math.min(R+se,g+l)),D()},destroy(){cancelAnimationFrame(q),clearTimeout(U),$e?.disconnect();for(let[l,h,b]of Re)l.removeEventListener(h,b);p?.replaceChildren(),delete e.dataset.live}}}var Je='<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',et='<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',tt='<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',rt='<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',nt='<path d="M10 12h4"/><path d="M10 8h4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>',at='<path d="M16 2v3"/><path d="M17 15.5v1.7l1 .625"/><path d="M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935"/><path d="M3 9h9.873"/><path d="M8 2v3"/><circle cx="17" cy="17" r="5"/>',ot='<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',ct='<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',it='<circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/>',lt='<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',st='<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',pt='<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',dt='<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',ut='<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',ht='<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',mt='<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',ft='<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',gt='<circle cx="5" cy="6" r="3"/><path d="M12 6h5a2 2 0 0 1 2 2v7"/><path d="m15 9-3-3 3-3"/><circle cx="19" cy="18" r="3"/><path d="M12 18H7a2 2 0 0 1-2-2V9"/><path d="m9 15 3 3-3 3"/>',bt='<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',yt='<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',Mt='<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',kt='<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',vt='<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11"/>',xt='<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',St='<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',wt='<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',Vt='<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',At='<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>',Lt='<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',Pt='<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',Ct='<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',Et='<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',Ht='<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',zt='<path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/>',It='<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/><path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5"/><path d="M12 17h.01"/>',Tt='<path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/>',$t='<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',Rt='<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',Dt='<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',Gt='<path d="M13 21h8"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',qt='<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',jt='<path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/>',Bt='<path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15"/><circle cx="18" cy="19" r="3"/><circle cx="6" cy="5" r="3"/>',_t='<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>',Ft='<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',Ot='<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',Nt='<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',Ut='<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',Wt='<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',Xt='<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',Kt='<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',Qt='<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',Yt='<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',Zt='<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>',Jt='<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',er='<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',tr='<path d="M2 21a8 8 0 0 1 13.292-6"/><circle cx="10" cy="8" r="5"/><path d="M19 16v6"/><path d="M22 19h-6"/>',rr='<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',nr='<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',ar='<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>';var Sr=[["webhook|وب‌هوک|api|integration|connect|یکپارچه|اتصال",jt,"bridge"],["api key|token|password|کلید|رمز|passkey",xt,"lock"],["delete|erase|remove|حذف|پاک کردن",Yt,"lock"],["privacy|anonym|consent|حریم|ناشناس|رضایت",Ut,"shield"],["risk|dispute|conflict|leak|integrity|fraud|takedown|خطر|ریسک|اختلاف|تعارض|تقلب|تخلف",Nt,"shield"],["compare|differ|versus|change|مقایسه|تفاوت|تغییر",gt,"review"],["invit|دعوت",tr,"mail"],["how|guide|help|support|راهنما|چطور|چگونه|پشتیبانی|کمک",At,"review"],["suggest|advis|assistant|copilot|refin|ai|پیشنهاد هوش|دستیار|هوش مصنوعی|مشاور هوش",Xt,"agent"],["agent|automation|workflow|خودکار|گردش",tt,"agent"],["interview|rehears|practice|star|مصاحبه|تمرین",$t,"talk"],["transcript|recording|video|متن گفت|ضبط|ویدیو",nr,"talk"],["question|سؤال|سوال|پرسش",It,"talk"],["reminder|notification|notice|alert|یادآور|اعلان|هشدار",et,"broadcast"],["free time|availab|slot|booking|session|meeting|زمان‌های آزاد|زمان آزاد|نوبت|رزرو|جلسه",at,"meeting"],["calendar|closure|day off|days off|event|week|month|holiday|تقویم|تعطیل|رویداد|هفته|ماه",ot,"meeting"],["history|earlier|previous|version|recent|activity|سابقه|تاریخچه|قبلی|نسخه|اخیر|فعالیت",yt,"review"],["pending|waiting|deadline|request|انتظار|مهلت|درخواست",Mt,"review"],["reward|bonus|پاداش|هدیه",ft,"billing"],["plan and usage|billing|invoice|wallet|payment|income|صورت‌حساب|صورتحساب|کیف پول|پرداخت|درآمد",ar,"billing"],["salary|pay|price|cost|budget|money|حقوق ماه|دستمزد|حقوق‌ها|دریافتی|قیمت|هزینه|بودجه",Je,"billing"],["tax|insurance|مالیات|بیمه",qt,"billing"],["contract|clause|law|legal|policy|policies|terms|قرارداد|ماده|بند|قانون|وکیل|وکلا|شرایط|سیاست",_t,"lock"],["template|design|theme|photo|قالب|طرح|پوسته|عکس",Dt,"gallery"],["credential|badge|certificate|verif|گواهی|نشان|اعتبار|مدرک|مدارک|استعلام",lt,"shield"],["score|rating|review|feedback|امتیاز|نظر|بازخورد",Kt,"metrics"],["strength|weak|skill|competenc|مهارت|توانایی|نقاط قوت|شایستگی",Zt,"tools"],["assessment|exam|test|ارزیابی|آزمون",mt,"tools"],["course|learn|resource|lesson|دوره|آموزش|یادگیری|منابع|منبع",bt,"path"],["goal|target|هدف",Qt,"path"],["milestone|roadmap|path|onboarding|step|مسیر|نقشه|گام|مرحله|مراحل",Bt,"path"],["task|to do|checklist|check|کارها|وظیفه|وظایف|چک‌لیست|بررسی",Ct,"tools"],["statistic|distribution|report|trend|load|median|metric|index|آمار|گزارش|توزیع|روند|شاخص|نمودار",ct,"metrics"],["letter|mail|e-mail|message|نامه|ایمیل|پیام|مکاتبه",Et,"mail"],["conversation|chat|reply|replies|گفت‌وگو|گفتگو|پاسخ",Tt,"talk"],["channel|campaign|publish|publication|program|share|کانال|کمپین|انتشار|اشتراک",zt,"broadcast"],["link|address|embed|پیوند|لینک|نشانی",Pt,"bridge"],["import|upload|csv|file|ورود اطلاعات|بارگذاری|فایل|پرونده",Jt,"review"],["pool|package|kit|bank|استخر|بسته|بانک",Rt,"search"],["company|employer|organi[sz]ation|branch|شرکت|سازمان|کارفرما|شعبه|شعب",nt,"network"],["referr|mentor|member|team|people|guest|candidate|applicant|معرف|منتور|عضو|اعضا|تیم|افراد|مهمان|متقاضی|نامزد|همکار",rr,"people"],["role|job|opening|posting|vacanc|position|lane|نقش|شغل|آگهی|فرصت|موقعیت|سمت",rt,"board"],["about|profile|account|نمایه|حساب|درباره|پروفایل",er,"people"],["resume|résumé|cv|document|note|رزومه|سند|یادداشت",ut,"review"],["city|cities|location|شهر|محل",Ht,"network"],["search|find|جست‌وجو|جستجو|یافتن|پیدا",Ft,"search"],["filter|threshold|criteria|limit|معیار|فیلتر|محدودیت|آستانه",Wt,"tools"],["setting|preference|تنظیم",Ot,"tools"],["decision|approv|تصمیم|تأیید|تایید",it,"review"],["status|result|summary|وضعیت|نتیجه|خلاصه",st,"metrics"],["saved|inbox|received|ذخیره|دریافت‌شده|صندوق",vt,"board"],["data|داده",dt,"metrics"],["write|edit|draft|نوشتن|ویرایش|پیش‌نویس",Gt,"review"],["time|hour|زمان|ساعت",pt,"meeting"],["image|gallery|portfolio|تصویر|نمونه‌کار",kt,"gallery"],["section|part|field|بخش|قسمت|ستون",wt,"board"],["improve|idea|better|بهتر|بهبود|ایده",Lt,"agent"],["start|new|شروع|تازه|جدید",ht,"path"],["government|court|کانون|دادگاه|اداره",St,"lock"],["product|feature|محصول|امکانات",Vt,"tools"]],or=e=>e.toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/\s+/g," ").trim(),wr=Sr.map(([e,t,r])=>({icon:t,device:r,test:new RegExp(`(?<![\\p{L}\\u200c])(?:${e.split("|").map(n=>/^[a-z]{1,3}$/.test(n)?`${n}s?(?!\\p{L})`:n).join("|")})`,"u")})),Ce=new Map;function cr(e){let t=or(e).slice(0,80),r=Ce.get(t);return r===void 0&&(r=wr.find(n=>n.test.test(t))??null,Ce.size<500&&Ce.set(t,r)),r}var ir=e=>cr(e)?.icon??null,Ee=e=>Ne(or(e).slice(0,100))??cr(e)?.device??null;var Vr=e=>e in Ve,Ar="http://www.w3.org/2000/svg",lr=e=>!e.hasAttribute("data-plain")&&!e.querySelector("svg, img, button, input, .avatar"),pe=document.querySelector("main h1.section-title")??document.querySelector("main h1:not(.auth-art *)");if(pe&&lr(pe)&&!document.querySelector("main svg[data-iso]")){let e=pe.dataset.device??Ee(pe.textContent??"")??Ee(document.querySelector("main .section-sub")?.textContent??"");if(e){let t=document.createElementNS(Ar,"svg");t.setAttribute("class","iso-scene title-device"),t.setAttribute("viewBox","0 0 480 372"),t.setAttribute("aria-hidden","true"),t.dataset.iso=e,pe.classList.add("with-device"),pe.prepend(t)}}for(let e of document.querySelectorAll("main :is(.card, .stack) h2")){let t=lr(e)&&ir(e.textContent??"");if(!t)continue;let r=document.createElement("span");r.className="section-sign",r.setAttribute("aria-hidden","true"),r.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${t}</svg>`,e.classList.add("signed"),e.prepend(r)}for(let e of document.querySelectorAll("svg[data-iso]")){let t=(e.dataset.iso??"").split(" ").filter(Boolean).slice(0,4);if(!t.length)continue;let r=Xe(t.map(i=>({id:i,device:We[i]??(Vr(i)?i:"tools")})));e.innerHTML=Ye(r);let n=e.parentElement,o=new Map([...n.querySelectorAll("[data-pin]")].map(i=>[i.dataset.pin,i])),s=i=>{for(let[m,g]of o)g.classList.toggle("hot",m===i)},u=(i,m)=>e.dispatchEvent(new CustomEvent(i,{bubbles:!0,detail:m})),p=Ze(e,r,{pins:o,onHover:i=>{s(i),u("iso-hover",i)},onPress:i=>u("iso-press",i)});for(let[i,m]of o){let g=()=>{p.focus(i),s(i)},x=()=>{p.focus(null),s(null)};m.addEventListener("pointerenter",g),m.addEventListener("focus",g),m.addEventListener("pointerleave",x),m.addEventListener("blur",x)}e.addEventListener("iso-focus",i=>{let m=i.detail;p.focus(m),s(m)})}})();

;
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const data = JSON.parse($("content-data").textContent);
  const query = new URLSearchParams(location.search);
  const lang = ["en", "fa"].includes(query.get("lang")) ? query.get("lang") : data.locale;
  const fa = lang === "fa";
  const t = (en, persian) => fa ? persian : en;
  const local = (row) => row[fa ? 1 : 0];
  const root = document.documentElement;
  root.lang = lang;
  root.dir = fa ? "rtl" : "ltr";
  const num = (n) => n.toLocaleString(lang);
  document.title = data.name[lang] + t(" · Product guide", " · راهنمای محصول");
  $("nav").ariaLabel = t("Guide", "راهنما");
  const make = (tag, text) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    return el;
  };
  const marked = (node, on) => node.setAttribute("aria-pressed", String(on));
  const key = (n) => (n < 9 ? num(0) : "") + num(n + 1);
  const save = (name, value) => {
    const url = new URL(location.href);
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
    try { history.replaceState(null, "", url); } catch {}
  };
  function route(section, item) {
    const url = new URL(data.ref, location.href);
    url.searchParams.set("lang", lang);
    url.searchParams.set("theme", root.dataset.theme);
    if (data.combined || data.suite || data.id === "core") url.searchParams.set("product", data.id);
    url.searchParams.set("section", section);
    if (item) url.searchParams.set("item", item);
    return url.href;
  }
  function switchGuide(id, locale) {
    const url = new URL(location.href);
    if (id !== data.id) { url.search = ""; url.hash = ""; }
    if (data.combined) {
      url.pathname = url.pathname.replace(/[^/]*$/, id + "-" + locale + ".html");
      url.searchParams.delete("lang");
    } else {
      if(data.suite) url.pathname = url.pathname.replace(/[^/]*$/, "guide-"+id+".html");
      url.searchParams.set("lang", locale);
    }
    url.searchParams.set("theme", root.dataset.theme);
    location.assign(url);
  }
  $("language").onclick = () => switchGuide(data.id, t("fa", "en"));
  $("language").ariaLabel = t("فارسی", "English");
  if ($("switch")) {
    const groups = new Map();
    for (const [id, name, group] of data.products) {
      if (!groups.has(group)) {
        const option = make("optgroup");
        option.label = fa ? ({Core:"هسته", Hire:"استخدام", Shared:"مشترک", Talent:"کارجو"}[group] || group) : group;
        groups.set(group, option);
        $("switch").append(option);
      }
      groups.get(group).append(new Option(name[lang], id, false, data.id === id));
    }
    $("switch").onchange = () => switchGuide($("switch").value, lang);
  }
  function theme(light) {
    root.dataset.theme = light ? "light" : "dark";

    for (const link of document.querySelectorAll("#return-directory, #step-link[href], #components a, #open-ref[href], #results a, [data-manual-link]")) {
      const url = new URL(link.href);
      url.searchParams.set("theme", root.dataset.theme);
      if (link.id === "return-directory") url.searchParams.set("lang", lang);
      link.href = url.href;
    }
    $("theme").ariaLabel = $("theme").title = light ? t("Use dark mode","حالت تیره") : t("Use light mode","حالت روشن");
  }
  theme(query.get("theme") === "light");
  $("theme").onclick = () => {
    theme(root.dataset.theme !== "light");
    save("theme", root.dataset.theme);
  };

  function diagram(id, labels, pick) {
    const wrapper = $(id);
    const svg = wrapper.querySelector("svg[data-iso]");
    const controls = [...wrapper.querySelectorAll("[data-pin]")];
    const focus = (i) => svg.dispatchEvent(new CustomEvent("iso-focus", {detail: controls[i]?.dataset.pin || null}));
    wrapper.addEventListener("iso-press", e => {
      const index = controls.findIndex(c => c.dataset.pin === e.detail);
      if (index !== -1) pick(index, true);
    });
    wrapper.setAttribute("role", "group");
    wrapper.ariaLabel = labels.join(" · ");
    controls.forEach((node, i) => {
      node.ariaLabel = node.title = num(i + 1) + " · " + labels[i];
      node.textContent = num(i + 1);
      node.onclick = () => pick(i, true);
    });
    return {
      select(i) { controls.forEach((node, j) => marked(node, i === j)); },
      link(node, i) {
        for (const event of ["focus","pointerenter"]) node.addEventListener(event, () => focus(i));
        for (const event of ["blur","pointerleave"]) node.addEventListener(event, () => focus(-1));
      }
    };
  }
  const walk = data.tour.map(item => item[lang]);
  const tabs = [];
  let selectedStep=0, onStep;
  function watchStep(update) {
    onStep=update;
    update(selectedStep);
  }
  function step(i, reveal = false) {
    const [title,...copy] = walk[i];
    const item = data.tour[i];
    tour.select(i);
    tabs.forEach((tab, j) => {
      tab.setAttribute("aria-selected", String(i === j));
      tab.tabIndex = i === j ? 0 : -1;
    });
    $("instructions").setAttribute("aria-labelledby", tabs[i].id);
    $("progress").textContent = t("Step " + num(i+1) + " of 3", "گام " + num(i+1) + " از ۳");
    $("step-name").textContent = title;
    $("step-link").href = route("handbook", item.id);
    $("feature-page").href = "#guide/" + encodeURIComponent(item.id);
    const note = data.chapters.find(ch => ch.id === item.id);
    $("step-note").replaceChildren(make("strong", t("Watch for this", "نکتهٔ کاربردی")), make("p", local(note.tip)));
    const phases = t(["Before you begin","What to do","Check the result"], ["پیش از شروع","مراحل انجام","بررسی نتیجه"]);
    $("step-body").replaceChildren(...copy.map((paragraph,j) => {
      const block = make("div");
      block.append(make("h3", phases[j]), make("p", paragraph));
      return block;
    }));
    selectedStep=i;
    onStep?.(i);
    save("step", item.id);
    if (reveal) {
      tabs[i].focus({preventScroll:true});
      $("steps").scrollIntoView({block:"start"});
    }
  }
  const tour = diagram("drawing", walk.map(item=>item[0]), step);
  $("steps").ariaLabel = t("Walkthrough", "راهنمای گام به گام");
  $("tabs").ariaLabel = $("steps").ariaLabel;
  for (const [i, [title]] of walk.entries()) {
    const tab = make("button");
    tab.id = "action-" + i;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "instructions");
    tab.append(make("i", key(i)), make("span", title));
    tab.onclick = () => step(i);
    tab.onkeydown = e => {
      const dir = fa ? -1 : 1;
      const next = {Home:0, End:2, ArrowRight:(i+dir+3)%3, ArrowLeft:(i-dir+3)%3}[e.key];
      if (next === undefined || e.isComposing) return;
      e.preventDefault();
      step(next);
      tabs[next].focus();
    };
    tour.link(tab,i);
    tabs.push(tab);
    $("tabs").append(tab);
  }
  step(Math.max(0, data.tour.findIndex(c => c.id === query.get("step"))));

  const parts = [
    [t("Sign-in and permissions", "ورود و دسترسی"),
     data.id==="core"
       ? t("Core signs users in through OpenID Connect. The selected workspace and the caller’s scopes determine which records and actions they can access.", "ورود در رسانا با OpenID Connect انجام می‌شود. فضای کاری و دسترسی‌های کاربر تعیین می‌کند چه داده‌ها و کارهایی در دسترس اوست.")
       : t("Sign in through Core for a connected workspace. The product checks the signed-in identity and access to the requested record. Local development sign-in is described below.", "برای محیط متصل از رسانا وارد شوید. محصول هویت کاربر و دسترسی او به رکورد درخواستی را بررسی می‌کند. روش ورود در محیط توسعه پایین‌تر آمده است."),
     "scopes", t("Permissions","دسترسی‌ها")],
    [t("Web app and API","برنامه و API"),
     t("The interface calls the product API. Open a route to inspect its parameters, request body and responses. The reference lists " + num(data.api.length) + " operations.",
       "رابط کاربری API محصول را فراخوانی می‌کند. برای دیدن ورودی، بدنهٔ درخواست و پاسخ‌ها یک مسیر را باز کنید. مرجع شامل " + num(data.api.length) + " عملیات است."),
     "api",t("API operations","عملیات API")],
    [local(data.store), local(data.data), "handbook", t("Product handbook","راهنمای محصول")],
    [t("Agent tools and approvals","ابزارها و تأییدها"),
     t("Core gives the assistant tools through MCP. The product enforces permissions. A proposed action can wait for a human decision. Check its receipt before repeating it.",
       "رسانا ابزارهای دستیار را از طریق MCP در اختیارش می‌گذارد. محصول دسترسی را بررسی می‌کند. ممکن است پیشنهادی منتظر تصمیم انسان باشد. پیش از تکرار، رسید آن را ببینید."),
     "tools", t("Agent tools","ابزارهای دستیار")]
  ];
  const systems = [];
  function pickPart(i, reveal=false) {
    schema.select(i);
    systems.forEach(({button, text}, j) => {
      button.setAttribute("aria-expanded", String(j===i));
      text.hidden = j!==i;
    });
    save("part", String(i+1));
    if (reveal) {
      systems[i].button.focus({preventScroll:true});
      if (matchMedia("(max-width:860px)").matches) systems[i].button.scrollIntoView({block:"nearest"});
    }
  }
  const schema = diagram("architecture",parts.map(p=>p[0]),pickPart);
  for (const [i, [title, description,section,action]] of parts.entries()) {
    const box=make("div"),button=make("button"),text=make("p",description), link=make("a",action);
    button.append(make("i",key(i)),make("span",title));
    text.id="part-"+i;
    button.setAttribute("aria-controls",text.id);
    link.href=route(section);
    text.append(link);
    button.onclick=()=>pickPart(i);
    schema.link(button,i);
    systems.push({button,text});
    box.append(button,text);
    $("components").append(box);
  }
  pickPart(/^[1-4]$/.test(query.get("part")) ? Number(query.get("part"))-1 : 0);
  const dialog=$("full");
  dialog.ariaLabel=data.name[lang];
  $("preview").ariaLabel=t("Enlarge screenshot","بزرگ کردن تصویر");
  let invoker;
  for (const trigger of [$("preview"),$("expand")]) {
    trigger.onclick=()=>showImage(trigger, $("preview").querySelector("img").src, data.name[lang]);
  }
  function showImage(trigger, path, label) {
    invoker = trigger;
    dialog.querySelector("strong").textContent = label;
    const image = dialog.querySelector("img");
    image.src = path;
    image.alt = label;
    dialog.ariaLabel = label;
    dialog.showModal();
    $("close").focus();
  }
  $("close").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>invoker?.focus({preventScroll:true}));
  function instruction(title, note) {
    const node = make("div");
    node.append(make("h3", title), make("p", note));
    $("commands").append(node);
    return node;
  }
  function command(text, target=$("commands"), caption=t("Terminal", "پایانه"), syntax="shell") {
    const box = make("div"), head = make("div"), code = make("pre", text);
    box.className = "command";
    code.dir = "ltr";
    code.tabIndex = 0;
    const copy = t("Copy","کپی"), button = make("button", copy);
    const state = make("span", caption);
    state.setAttribute("role", "status");
    if (syntax !== "shell") {
      box.classList.add("prose-command");
      code.dir = fa ? "rtl" : "ltr";
    }
    button.setAttribute("aria-label", t("Copy ", "کپی ") + caption);
    let reset;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        state.textContent = t("Copied","کپی شد");
      } catch {
        const selection = getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(code);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        state.textContent = t("Use Ctrl+C or ⌘C","با Ctrl+C یا ⌘C کپی کنید");
      }
      clearTimeout(reset);
      reset = setTimeout(() => state.textContent = caption, 3200);
    };
    head.append(state, button);
    box.append(head, code);
    target.append(box);
    return box;
  }

  const compare = $("compare");
  compare.append(new Option(t("This stack only","فقط این محصول"),""));
  for (const [id, name] of data.compare) {
    compare.append(new Option(name[lang],id));
  }
  function ports() {
    const other = data.compare.find(([id])=>id===compare.value);
    const list = other ? data.host_ports.filter(port=>other[2].includes(port)) : data.host_ports;
    const out = $("comparison");
    if (other && !list.length) {
      out.textContent = t("No shared host ports in the documented setup. Check your overrides before starting.",
        "در پیکربندی راهنما، درگاه مشترکی وجود ندارد. تغییرات خود را پیش از اجرا بررسی کنید.");
      return;
    }
    const ports=make("code",list.join(", "));
    ports.dir="ltr";
    out.replaceChildren(other ? t("Host ports in use by both","درگاه‌های مشترک روی میزبان")
      : t("Host ports for this setup","درگاه‌های میزبان در این پیکربندی"),ports);
    if(other) out.append(t("Run these stacks separately or change the host mappings and the corresponding URLs.",
      "محیط‌ها را جداگانه اجرا کنید یا نگاشت درگاه‌های میزبان و نشانی‌های مربوط به آن‌ها را تغییر دهید."));
  }
  compare.onchange=ports;
  ports();
  const account = ["account","jaryan","network"].includes(data.setup);
  const deps = ["Docker", "Compose v2"];
  if (data.run.startsWith("make")) deps.push("Make");
  if (data.setup === "core") deps.push("OpenSSL");
  if (["sourcing","seed"].includes(data.setup) || data.id === "tavan") deps.push("uv");
  instruction(t("Prerequisites","پیش‌نیازها"), deps.join(" · ") + ". " + (account
    ? t("Start Resana Core on port 8080 and register the product’s callback and service client. Keep the client secret in the backend.",
        "رسانا را روی درگاه ۸۰۸۰ اجرا کنید. نشانی بازگشت محصول و سرویس آن را ثبت کنید. کلید سرویس را فقط در سمت سرور نگه دارید.")
    : t("Run one development stack at a time if web, database or sign-in ports overlap.",
        "اگر درگاه‌های وب، پایگاه داده یا ورود یکسان‌اند، هر بار فقط یک محیط توسعه اجرا کنید.")));
  if (account || data.setup === "niroo") {
    if (data.setup !== "jaryan") command("test -f .env || cp .env.example .env");
    if (account) {
      const vars = ["CORE_CLIENT_SECRET","SESSION_SECRET"];
      if (data.id === "vitrin") vars.push("POSTGRES_PASSWORD");
      if (data.id === "tajrobe") vars.push("CALENDAR_FEED_SECRET");
      if (data.id === "separ") vars.push("SEPAR_DATA_KEY");
      const item = instruction(t("Configure the environment","تنظیم محیط"),
        t("Use the secret issued by Core and generate independent random values for the other settings. Keep them out of Git.",
          "کلید سرویس را از رسانا بگیرید و برای بقیهٔ تنظیمات مقادیر تصادفی جداگانه بسازید. این مقادیر را در گیت ثبت نکنید."));
      const keys = make("p");
      keys.dir = "ltr";
      vars.forEach((value,i) => {
        if (i) keys.append(" · ");
        keys.append(make("code",value));
      });
      item.append(keys);
    }
  }
  const notes = {
    core: t("Make stores a local signing secret in var/. Reuse it to preserve local sessions. Start a product separately to use its tools.",
      "دستور راه‌اندازی کلید محلی را در var/ نگه می‌دارد. برای حفظ نشست‌ها کلید را نگه دارید. برای دسترسی به ابزار هر محصول، خود آن را هم راه بیندازید."),
    seed: t("The development target loads sample records after startup. Use a disposable database.",
      "پس از راه‌اندازی، دادهٔ تمرینی بارگذاری می‌شود. یک پایگاه دادهٔ موقت در نظر بگیرید."),
    niroo: t("Development mode allows local sign-in codes. Start with the default rules. Real messaging and model calls need separate configuration.",
      "در حالت توسعه کد ورود محلی در دسترس است. با قواعد پیش‌فرض شروع کنید. ارسال پیام و فراخوانی مدل تنظیمات جداگانه می‌خواهند."),
    sourcing: t("Allow outbound access for the free model catalogue. Provider credentials are configured separately.",
      "برای دریافت فهرست مدل‌های رایگان دسترسی خروجی لازم است. کلیدهای ارائه‌دهندگان را جداگانه تنظیم کنید."),
    bundled: t("Compose runs the development services. Wait for the database, API and web app to finish starting.",
      "سرویس‌های توسعه با کامپوز اجرا می‌شوند. برای آماده شدن پایگاه داده، API و وب صبر کنید."),
    devIdentity: t("The development identity service is for local accounts only. Use Core for a connected workspace.",
      "سرویس هویت توسعه فقط برای حساب‌های محلی است. برای فضای کاری متصل از رسانا استفاده کنید."),
    jaryan: t("Reserve a different PostgreSQL host port from Core. Start the API, source directory and web before enabling delivery workers.",
      "برای پایگاه داده یک درگاه میزبان متفاوت از رسانا انتخاب کنید. ابتدا API، فهرست منابع و وب را راه بیندازید و سپس ارسال را فعال کنید."),
    network: t("Compose joins resana-core_default. Set RESANA_NETWORK if Core uses another Docker network.",
      "کامپوز به شبکهٔ resana-core_default می‌پیوندد. اگر شبکهٔ رسانا متفاوت است RESANA_NETWORK را تنظیم کنید."),
    account: t("Verify that the browser and API can reach the same Core issuer. Keep the backend address accessible inside Compose.",
      "نشانی صادرکنندهٔ هویت را در وب و API یکسان نگه دارید. نشانی داخلی سرویس باید از شبکهٔ کامپوز در دسترس باشد.")
  };
  instruction(t("Project prerequisites","نیازهای این محصول"),local(data.ops.prepare));
  instruction(t("Start the stack","راه‌اندازی"),notes[data.setup]);
  command(data.run);
  const verify = instruction(t("Open the application","باز کردن برنامه"),
    t("Check that the landing page loads. Sign in with a test account before trying the first step above.",
      "نمایش صفحهٔ نخست را بررسی کنید. پیش از اجرای گام اول، با حساب آزمایشی وارد شوید."));
  const port = Number(data.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new RangeError("Invalid local port");
  const address = "http://localhost:" + port;
  const launch = make("a",address);
  launch.dir = "ltr";
  launch.href = address;
  launch.className = "inline";
  verify.append(launch);


  const catalog = {
    handbook: [t("Guides","راهنما"), data.guides.map(([id,en,fa],i) => [id,key(i),t(en,fa),"",en+" "+fa])],
    workflows: [t("Workflows","گردش‌کارها"),data.flows.map(row =>
      [row.id,t("Flow","گردش‌کار"),row.title[lang],row.steps.join(" → "),row.agent+" "+row.id])],
    events: [t("Events","رویدادها"),
      ["publishes","consumes","webhooks"].flatMap((kind,i)=>data[kind].map(name=>[
        kind+" "+name,
        [t("Out","خروجی"),t("In","ورودی"),t("Hook","وب‌هوک")][i],
        name,
        [t("Published event","رویداد منتشرشده"),t("Subscribed event","رویداد دریافتی"),t("Webhook","وب‌هوک")][i],
        kind
      ]))],
    api: ["API",data.api.map(([method,path,summary])=>[method.toLowerCase()+" "+path,method,path,summary])],
    tools: [t("Agent tools","ابزارهای دستیار"),data.tools.map(([kind,name,gated])=>
      [kind+" "+name,kind,name,gated ? t("Requires activation","نیازمند فعال‌سازی") : ""])]
  };
  let active = catalog[query.get("category")]?.[1]?.length && Object.hasOwn(catalog,query.get("category")) ? query.get("category") : "handbook";
  let limit = 8;
  const categories = new Map();
  const search = $("query");
  search.ariaLabel = search.placeholder = t("Search this section","جست‌وجو در این بخش");
  search.value = (query.get("filter") || "").slice(0,180);
  search.maxLength = 180;
  function fold(value) {
    return value.normalize("NFKC").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک")
      .replace(/[\u064B-\u065F\u200C\u200D]/g,"").trim();
  }
  function update() {
    const terms = fold(search.value).split(/\s+/);
    const matches = catalog[active][1].filter(row => {
      const haystack = fold(row.join(" "));
      return terms.every(term => haystack.includes(term));
    });
    for (const [name,b] of categories) marked(b,name === active);
    $("open-ref").href = route(active);
    $("reset").hidden = !search.value;
    $("result-count").textContent = num(matches.length)+" "+t(matches.length===1?"result":"results","نتیجه");
    const list = $("results");
    const fragment = document.createDocumentFragment();
    for (const [id, badge,title,summary] of matches.slice(0,limit)) {
      const link = make("a"), kind = make("i",badge), field = make("span");
      link.href = route(active,id);
      kind.dir = "auto";
      if (["api","tools","events"].includes(active)) {
        const technical = make("code",title);
        technical.dir = "ltr";
        field.append(technical);
      } else field.append(make("bdi",title));
      if (summary && summary!==title) {
        const detail=make("small",summary);
        detail.dir="auto";
        field.append(detail);
      }
      const open = make("span", fa?"←":"→");
      open.setAttribute("aria-hidden","true");
      open.className = "navigate";
      link.append(kind,field,open);
      fragment.append(link);
    }
    if (!matches.length) fragment.append(make("p",t("Try a shorter term or switch sections.","عبارت کوتاه‌تری وارد کنید یا بخش دیگری را انتخاب کنید.")));
    list.replaceChildren(fragment);
    $("more").hidden = matches.length<=limit;
  }
  for(const [name,[label,rows]] of Object.entries(catalog)) {
    if (!rows.length) continue;
    const b = make("button",label+" · "+num(rows.length));
    b.onclick = ()=>{
      active=name;
      limit=8;
      save("category",name);
      update();
    };
    categories.set(name,b);
    $("categories").append(b);
  }
  search.oninput=()=>{limit=8;save("filter",search.value||null);update();};
  $("reset").onclick=()=>{search.value="";search.oninput();search.focus();};
  $("more").onclick=()=>{
    const first = limit;
    limit+=12;
    update();
    $("results").children[first]?.focus();
  };
  update();
  renderManual({ $, data, lang, fa, t, local, root, num, make, key, fold, route, command, showImage, catalog, save, watchStep });
})();

;


function guideDrawing(input) {
  "use strict";
  const {data,id,t,num,rtl}=input;
  const k=.8660254;
  const ink="var(--edge)", detail="var(--wire)", signal="var(--signal)";
  const page="var(--paper)", top="var(--lid)", face="var(--face)", side="var(--side)";
  const n=v=>Number(v.toFixed(2));
  const group=(x,y,body,scale=1,cls="")=>`<g transform="translate(${x} ${y}) scale(${scale})" class="${cls}">${body}</g>`;
  const turn=(a,body)=>`<g transform="rotate(${a})">${body}</g>`;
  const floor=(x,y,body)=>`<g transform="matrix(${k} .5 -${k} .5 ${x} ${y})">${body}</g>`;
  const panel=(x,y,body,sign=-1)=>`<g transform="matrix(${k} ${.5*sign} 0 1 ${x} ${y})">${body}</g>`;
  const path=(d,fill="none",stroke=ink,w=1.5,css="")=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" class="${css}"/>`;
  const line=(d,stroke=ink,w=1.5,css="")=>path(d,"none",stroke,w,css);
  const disk=(x,y,r,fill=face,stroke=ink,w=1.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const rect=(x,y,width,height,r=2,fill=face,stroke=ink,w=1.5)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join("");
  const animate=(css,body)=>`<g class="${css}">${body}</g>`;
  const led=(x=0,y=0,r=2.4)=>animate("plate-led",disk(x,y,r,signal,"none"));
  const rows=(x,y,widths,dy=8,c=detail,w=2)=>widths.map((size,i)=>line(`M${x} ${y+i*dy}h${size}`,c,w)).join("");
  function plate(x,y,a,b,h,fill=top,left=face,right=side,lineColor=ink,w=1.5){
    const t=(a+b)*.25, l=n((a+b)*.5*k), d=n((a-b)*.5*k), v=(a-b)*.25;
    return group(x,y,path(`M-${l} ${-v}L${d} ${t}V${t+h}L-${l} ${h-v}Z`,left,lineColor,w)+
      path(`M${d} ${t}L${l} ${v}v${h}L${d} ${t+h}Z`,right,lineColor,w)+
      path(`M-${l} ${-v}L${-d} -${t}L${l} ${v}L${d} ${t}Z`,fill,lineColor,w));
  }
  function base(r=107){

    const a=n(r*k-(2-Math.SQRT2)*8*k), b=r/2;
    const rim=(y,fill,c=ink)=>floor(0,y,rect(-r/2,-r/2,r,r,8,fill,c,1.35));
    const shell=(y,h,fill,cap)=>rim(y+h,fill,detail)+
      path(`M${-a} ${y}h${2*a}v${h}h${-2*a}Z`,fill,"none")+
      line(`M${-a} ${y}v${h}M${a} ${y}v${h}`,detail,1.25)+rim(y,cap);
    return shell(8,7,side,face)+shell(1,4,face,top)+
      floor(0,1,rect(-r/2+6,-r/2+6,r-12,r-12,5,"none",detail,1)).replace("<rect",'<rect stroke-dasharray="7 4"')+
      panel(-a*.7,b*.3+10,led(0,0,1.5)+line("M6 0h14",detail,1.4),1);
  }


  function bevel(a,b,sign,depth){
    const dx=sign*depth;
    return path(`M${-sign*a} ${-b}l${dx} ${-depth}L${sign*a+dx} ${b-depth}l${-dx} ${depth}Z`,side,"none")+
      line(`M${-sign*a} ${-b}l${dx} ${-depth}M${sign*a} ${b}l${dx} ${-depth}`,ink,1.4);
  }
  function upright(x,y,w,h,body,sign=-1,fill=face,depth=6,r=5){
    const box=f=>rect(-w/2,-h/2,w,h,r,f,ink,1.65);
    const edge=r*(1-Math.SQRT1_2);
    return panel(x+sign*depth*k,y-depth*.5,box(side),sign)+
      panel(x,y,bevel(w/2-edge,h/2-edge,sign,depth)+box(fill)+body,sign);
  }
  const port=(x,y)=>line(`M${x} ${y}h15`,detail,3.2);
  function consoleScreen(body,sign=1){
    return plate(0,0,58,39,4,face)+plate(0,-23,14,11,23,side)+
      upright(0,-67,118,82,rect(-54,-36,108,64,3,page,detail,1.2)+body+led(0,34,1.6),sign,face,7)+
      floor(1,10,rect(-36,-6,72,20,3,face)+repeat(3,i=>repeat(10,j=>rect(-32+6.5*j,-3+5*i,4,2.5,.4,detail,"none"))));
  }
  const terminal=()=>consoleScreen(
    line("M-42 -20l10 8 -10 8 M-24 -4h15",signal,3.7)+rows(-42,9,[73,47],9,detail,2.2)+
    animate("plate-led",rect(-4,-15,6,13,1,ink,"none")));
  const avatar=(x,y,scale=1)=>group(x,y,disk(0,-7,7,ink,"none")+path("M-14 12Q-13 0 0 0T14 12Z",ink,"none"),scale);
  function pageIcon(body,sign=-1,h=105,w=78){
    return upright(-sign*6,-h/2-6,w,h,body,sign,face,4,4);
  }
  const sheet=(sign=-1,extra="")=>pageIcon(rect(-29,-41,23,26,3,top,detail)+avatar(-17.5,-27,.67)+rows(2,-36,[23,26,15],8,ink,2.1)+
    rows(-28,-4,[50,56,37,48,52],8)+line("M-26 39l9-6 -2 6 8-4 5 4 7-3",ink,1.7)+extra,sign);
  const board=(sign=-1)=>consoleScreen(
    repeat(3,i=>group(i*33-47,-26,line("M0 0h21",ink,2.3)+repeat(2,j=>
      animate(i===1&&j===1?"plate-slide":"",rect(0,7+j*21,26,16,2,j===0&&i===1?ink:top,detail,1.2)+
        line(`M4 ${12+j*21}h16m-16 5h10`,i===1&&j===0?side:detail,1.3))))),sign);
  function stamp(body,sign=-1,x=25,y=-24,r=23){
    const a=r*Math.SQRT1_2;
    return group(x,y,panel(sign*5*k,-2.5,disk(0,0,r,side,ink),sign)+
      panel(0,0,bevel(a,a,sign,5)+disk(0,0,r,face,ink,1.9)+disk(0,0,r-4,"none",detail,1)+body,sign));
  }
  const tick=()=>line("M-10 0l7 7 14-16",signal,4);
  function wheel(nr=7){
    return animate("plate-wheel",
      disk(0,0,34,"none",signal,6)+
      repeat(nr,i=>turn(i*360/nr,path("M-4 -7L-2.2 -36L-3 -44Q-3 -48 0 -48Q3 -48 3 -44L2.2 -36L4 -7Z",signal,"none")+
        disk(0,-34,3.6,signal,"none")))+
      disk(0,0,10,signal,"none")+disk(0,0,4.7,face,"none"));
  }
  function kubernetes(){
    const point=(i,r)=>[n(Math.sin(i*2*Math.PI/7)*r),n(-Math.cos(i*2*Math.PI/7)*r)];
    const badge=r=>"M"+Array.from({length:7},(_,i)=>point(i,r).join(" ")).join("L")+"Z";
    const edge=i=>{
      const [x,y]=point(i,65), [u,v]=point((i+1)%7,65);
      return path(`M${x} ${y}l-10 -10L${u-10} ${v-10}l10 10Z`,i===6?top:side,ink,1.45);
    };
    return plate(0,-2,46,32,4,face)+plate(-1,-38,14,11,37,side)+
      animate("plate-bob",panel(0,-78,[4,5,6,0].map(edge).join("")+path(badge(65),face,ink,2.4)+path(badge(59),"none",detail,1)+wheel()));
  }
  function cluster(){
    const units=data.ops.components, columns=units.length>6?3:2, depth=Math.ceil(units.length/columns);
    const step=Math.min(43,109/Math.max(columns,depth)), s=step-5;
    return repeat(units.length,i=>{
      const u=(i%columns-(columns-1)/2)*step;
      const v=(Math.floor(i/columns)-(depth-1)/2)*step;
      const h=data.ops.resources[units[i]].enabled?42:18;
      const x=n((u-v)*k),y=(u+v)*.5;
      const half=n(s*k*.5);
      const body=plate(0,-h,s,s,h,face,side,side)+
        animate("pod-cap",plate(0,-h-5,s,s,7,"currentColor",face,side)+
          floor(0,-h-5,rect(-s*.23,-s*.23,s*.46,s*.46,1,face,ink,1.2)))+
        panel(-half,-h+s*.25+7,led(0,0,1.7)+line(`M4 0h${s/2-7}`,detail,2),1)+
        (h>20?panel(half,-h+s*.25,repeat(4,j=>line(`M${j*3-5} 13v13`,detail,1.5))):"");
      return `<g data-workload="${i}" class="workload">${group(x,y-6,body)}</g>`;
    });
  }
  function reconcile(){
    const arrow=path("M-39 -8A40 40 0 0 1 28 -28L35 -36V-15H14L22 -23A31 31 0 0 0-30 -6Z",signal,"none");
    return plate(0,-2,60,43,5,face)+plate(0,-46,15,12,43,side)+
      animate("plate-bob",stamp(animate("plate-radar",arrow+turn(180,arrow))+
        group(0,0,wheel(),.46),-1,1,-74,55));
  }
  const chart=()=>plate(0,-1,80,57,7,side)+
    upright(-18,-58,74,88,rows(-24,-26,[24,36,48,24,44,30],9,detail),1,side)+
    upright(6,-50,79,86,line("M-25 -27h15m-7 9h37m-37 9h19m-26 9h24m-17 9h32m-32 9h9",ink,2.7),1)+
    stamp(group(0,0,wheel(8),.34),-1,32,-26,23);
  function container(x,y,c=face){
    return group(x,y,plate(0,0,51,26,26,c,face,side)+panel(-11,16,repeat(9,i=>line(`M${-18+i*4.5} -9v18`,detail,1.8)),1)+
      panel(22,20,line("M-9 -9h18v18H-9Z M0 -9V9M-5 -7V7M5 -7V7",detail,1.45)));
  }
  const containers=()=>container(-22,-38)+container(24,-11)+animate("plate-lift",container(-22,-68,ink));
  function docker(){
    let cargo="";
    for(const [x,y] of [[-54,-8],[-32,-8],[-10,-8],[12,-8],[34,-8],[-32,-30],[-10,-30],[12,-30],[-10,-52]]){
      cargo+=rect(x,y,19,18,1.5,ink,"none")+repeat(3,j=>line(`M${x+4+5*j} ${y+3}v12`,side,1.3));
    }
    const whale="M-62 15H32Q48 15 57 9Q48 0 52-14Q63-11 69 3Q80-1 91 6Q85 18 66 18Q46 57-7 57Q-54 56-62 15Z";
    return plate(0,-1,66,39,6)+animate("plate-bob",
      repeat(7,i=>panel(-12-(7-i)*k,-76-(7-i)*.5,path(whale,side,detail,1.4)))+
      panel(-12,-76,path(whale,face,ink,2)+cargo+disk(-33,28,3,signal,"none")+
        line("M-53 35Q-46 36-39 34",detail,2)));
  }
  function ansible(){
    return plate(0,-1,61,37,5)+plate(1,-35,15,9,33)+
      animate("plate-bob",stamp(path("M-19 16L-2 -23Q0 -28 3 -22L21 18Q22 23 17 21L-9 3L-15 16ZM-5 -2L10 9L0 -13Z",signal,"none").replace("<path",'<path fill-rule="evenodd"'),-1,0,-74,56));
  }
  const racks=()=>repeat(3,i=>group(0,-12-i*23,plate(0,-10,77,50,20,i===2?top:face)+
    panel(-22,11,led(-21,0)+port(-13,0)+line("M13 -3v6m4-6v6m4-6v6",detail,2.2),1)));
  const bridge=()=>plate(0,-3,96,68,5)+
    group(-32,-22,plate(0,0,26,26,20)+plate(0,-31,14,14,29,signal))+
    group(32,-22,plate(0,0,26,26,20)+plate(0,-31,14,14,29,signal))+
    upright(0,-65,109,45,line("M-39 0h27l-7 -7m7 7-7 7M39 0H12l7-7m-7 7 7 7",signal,3)+disk(0,0,4,ink,"none"),-1);
  const branch=()=>pageIcon(line("M-16 -28v58m32-58v10q0 18-16 18t-16 15",ink,4)+
    disk(-16,-31,7,face,signal,3)+disk(16,-31,7,face,signal,3)+disk(-16,30,7,signal,ink,3));
  const terraform=()=>plate(0,-2,54,36,5,face)+plate(1,-27,12,8,27,side)+
    animate("plate-bob",
      plate(-34,-123,35,5,35,face,ink,side)+plate(0,-103.4,35,5,35,face,ink,side)+
      plate(0,-63.4,35,5,35,face,ink,side)+plate(34,-103.4,5,35,35,face,side,top));
  const tofu=()=>plate(0,-59,68,68,59,top,face,side)+panel(-29.45,-12,disk(-14,-4,3.4,ink,ink)+
    disk(14,-4,3.4,ink,ink)+line("M-7 0q7 9 14 0",ink,3),1)+
    floor(0,-59,disk(-14,-14,5,face,detail)+disk(13,0,7,face,detail)+disk(-9,10,3,face,detail));
  const vagrant=()=>consoleScreen(path("M-27 -25l9-5 10 6 8 20 8-20 10-6 9 5-17 39-10 6-10-6Z",signal,"none")+
    line("M-26 -25l10 6 16 38m0 0 16-38 10-6",side,1.4));
  const ledger=()=>pageIcon(rows(-27,-40,[27,54,35,54,19],8)+rect(-28,5,56,32,2,top,detail)+
    line("M-28 15h56m-56 10h56M-5 5v32m19-32v32",detail,1.2),1);
  const shield=()=>pageIcon(path("M0-36Q14-25 29-24V-5Q29 23 0 39Q-29 23-29-5V-24Q-14-25 0-36Z",top,ink,2)+group(0,-1,tick(),1.38));
  const lock=()=>plate(0,-9,60,45,10)+
    upright(0,-44,68,56,disk(0,-5,7,signal,"none")+line("M0 1v11",signal,6),-1,face,17,8)+
    panel(-8,-76,line("M-20 0v-16a20 20 0 1 1 40 0V0",ink,10)+line("M-20 0v-16a20 20 0 1 1 40 0V0",side,5));
  const key=()=>upright(0,-56,91,47,disk(-22,0,13,top,ink,3.5)+disk(-22,0,5,face,ink,2)+
    line("M-9 0H31V9M18 0V7",ink,4),1,face,6,20);
  const calendar=(sign=-1)=>upright(0,-49,95,87,rect(-47,-43,94,20,4,ink,"none")+
    repeat(3,i=>repeat(5,j=>rect(-37+j*16,-14+i*16,10,10,2,i===1&&j===2?signal:top,detail,1)))+
    repeat(2,i=>rect(-28+i*49,-52,7,18,3,side,detail)),sign);
  const clock=()=>stamp(repeat(12,i=>turn(i*30,line("M0 -38v4",detail,1.8)))+
    line("M0 0l-16-10",ink,4)+animate("plate-sweep",line("M0 0v-29",signal,3))+
    disk(0,0,3.5,signal,"none"),1,0,-55,46);
  const mail=()=>upright(0,-44,104,68,
    path("M-51 -31L0 5L51 -31",top,ink,2)+line("M-51 31l40-34m22 0 40 34",ink,1.6)+led(0,6,3.8),1);
  const notebook=()=>sheet(1)+animate("plate-bob",panel(36,-52,turn(24,path("M-5 -42H5V30L0 43L-5 30Z",top,ink,2)+line("M-5 27H5M0 -35V22",detail,1.3)),1));
  const verified=()=>sheet(-1)+stamp(tick());
  const contract=()=>ledger()+stamp(tick(),1,-34,-25,21);
  const compare=()=>group(-22,-12,sheet(1),.9)+group(20,5,sheet(),.9)+stamp(line("M-8 -4h16m-16 8h16",signal,3),-1,28,-29,18);
  const lens=(x=15,y=-34)=>group(x,y,animate("plate-scan",
    panel(0,0,line("M18 18l21 21",ink,9)+line("M18 18l21 21",side,4)+
      disk(0,0,27,"none",face,8)+disk(0,0,30,"none",ink,1.7)+disk(0,0,23,"none",ink,1.7)+
      line("M-16 -7Q-12 -16 -1 -17",signal,2.4))));
  const search=()=>sheet(1)+lens(7,-54);
  const radar=()=>floor(0,-11,disk(0,0,54,side,ink,1.3)+repeat(3,i=>disk(0,0,14+i*16,"none",detail,1.2))+
    line("M-50 0H50M0 -50V50",detail)+animate("plate-radar",line("M0 0L26 -39",signal,3))+
    led(-24,10,3.1)+led(24,-34,3.1)+led(-8,34,2.9));
  const checklist=()=>pageIcon(rect(-15,-57,30,12,4,top,ink)+repeat(4,i=>group(-20,-31+i*20,
    rect(-6,-5,12,12,2,top,detail)+line("M14 1h32",detail,2.4)+(i<3?group(1,0,tick(),.5):""))));
  const resume=()=>plate(0,-6,79,45,6)+group(-7,-9,sheet(-1))+
    panel(22,-26,rect(-26,-16,52,32,4,top,ink)+avatar(-14,0,.72)+rows(0,-5,[19,16,10],5,detail,1.5));
  function stack(x,y,count,r=23){
    return group(x,y,repeat(count,i=>group(0,-i*8,`<ellipse rx="${r}" ry="${r*.58}" cy="7" stroke="${detail}" fill="${side}"/>`+
      path(`M-${r} 0v7a${r} ${r*.58} 0 0 0 ${2*r} 0v-7`,face,ink,1)+
      `<ellipse rx="${r}" ry="${r*.58}" fill="${top}" stroke="${ink}" stroke-width="1.2"/>`)));
  }
  const coins=()=>stack(2,-20,7)+stack(-27,0,4)+stack(22,13,3)+floor(22,-3,disk(0,0,10,face,detail));
  const graph=()=>repeat(4,i=>{const h=[28,62,47,91][i];
    return group((i-1.5)*23, (i-1.5)*-13.28,plate(0,-h,22,20,h,i===3?ink:top,face,side));});
  const person=(x,y,s,active=false)=>group(x,y,
    plate(0,0,25,24,4,face)+plate(0,-32,22,20,33,active?ink:top,face,side)+
    disk(0,-45,12,active?ink:top,ink,1.5)+line("M-8 -48q1-5 6-6",active?side:detail,1.45),s);
  const people=()=>person(-20,-18,.96)+person(30,-10,.91)+person(0,24,1.04,true);
  const talk=()=>person(-23,-6,1.05)+person(31,5,.92,true)+animate("plate-bob",panel(16,-87,
    path("M-31 -20H31V14H-7L-20 24V14H-31Z",face,ink,1.9)+repeat(3,i=>led(-12+i*12,-3,2.6))));
  const video=()=>consoleScreen(avatar(-20,-6,1.21)+avatar(22,-6,1.2)+
    line("M1 -32v52",detail,1.1)+animate("plate-led",rect(-8,14,16,7,3,ink,"none")),-1);
  const agent=()=>plate(0,-2,65,54,9)+plate(0,-21,25,27,18)+
    animate("plate-bob",upright(10,-69,94,66,rect(-37,-21,74,39,10,side,detail)+
      animate("plate-eyes",rect(-20,-11,7,17,3.5,signal,"none")+rect(12,-11,7,17,3.5,signal,"none"))+
      port(-7,25)+line("M0 -33v-17",ink,3)+disk(0,-54,5,ink,ink),-1,face,31,15)+
      panel(-45,-64,rect(-9,-9,18,20,6,top,ink)+led(0,0,3),1));
  const chip=()=>floor(0,0,repeat(4,i=>turn(90*i,repeat(6,j=>line(`M${-30+12*j} -37v-11`,detail,4)))))+
    plate(0,-16,78,78,16,face,side,face)+floor(0,-16,rect(-30,-30,60,60,4,side,ink)+
      line("M-20 13l11 -27 11 27m-17-9h12m17-16v25",signal,4)+led(23,-23,2));
  const database=()=>repeat(3,i=>group(0,-i*28-29,
    path("M-42 0v22A42 24.25 0 0 0 42 22V0",side,detail,1.5)+
    `<ellipse rx="42" ry="24.25" fill="${top}" stroke="${ink}" stroke-width="1.65"/>`+
    led(-27,29,2)+line("M-19 32l7 2",detail,1.5)));
  const roadmap=()=>repeat(4,i=>group((i-1.5)*19,(i-1.5)*-11,
    plate(0,-13*(i+1),42,21,13*(i+1),i===3?ink:top)))+
    group(30,-67,line("M0 1v-47",ink,2.2)+panel(0,-43,path("M0 0h26l-8 10 8 10H0Z",ink,ink,1.4),1));
  const pin=()=>plate(0,-5,59,59,7)+floor(0,-5,disk(0,0,18,"none",detail)+led())+
    animate("plate-bob",panel(0,-68,path("M0 51Q-34 9 -34 -7A34 34 0 1 1 34 -7Q34 9 0 51Z",face,ink,2.2)+disk(0,-6,13,ink,ink)));
  const bag=()=>upright(0,-43,93,66,line("M-15 -33v-10q0-4 4-4h22q4 0 4 4v10",ink,6)+
    line("M-46 -17v8l46 14 46-14v-8",detail,1.8)+rect(-6,-2,12,14,2,signal,ink),-1,face,17);
  const bell=()=>stamp(path("M-21 12Q-14 7-14-10A14 14 0 0 1 14-10Q14 7 21 12Z",top,ink,2.7)+
    line("M-5 18q5 7 10 0",ink,3)+led(0,-27,3),1,0,-53,43);
  const award=()=>upright(0,-37,40,46,path("M-20 29L0 14L20 29V-18H-20Z",top,ink,2),-1)+
    stamp(group(0,0,tick(),1.63),-1,0,-78,31);
  const phone=()=>upright(0,-59,60,113,rect(-24,-46,48,88,4,page,detail)+
    avatar(0,-24,.89)+rows(-16,-2,[31,22,29],6,detail,1.8)+rect(-16,23,32,10,2,signal,"none")+port(-7,49),1,face,7,9);
  const packageBox=()=>plate(0,-55,68,68,56,top)+
    floor(0,-55,rect(-8,-34,16,68,0,ink,ink,1))+panel(-29,-17,
      rect(-8,-21,16,14,0,ink,ink,1)+rect(-21,2,28,13,1,top,detail)+line("M-17 8h19",detail,2),1);
  const link=()=>panel(0,-58,turn(-28,rect(-15,-49,30,52,14,"none",ink,6)+rect(-15,-3,30,52,14,"none",ink,6)+line("M0 -17V17",signal,7)));
  const book=()=>panel(-35,-46,rect(-35,-44,72,88,3,face)+rows(-24,-29,[46,38,46,49,23,39],9),1)+
    panel(27,-46,rect(-35,-44,72,88,3,top)+rows(-25,-29,[35,46,22,47,49,36],9)+path("M10 -43v34l7-5 7 5v-34Z",ink,"none"));
  const applicantFiles=()=>{
    const identity=(x,y,active)=>upright(x,y,70,89,
      rect(-25,-33,22,25,3,top,detail)+avatar(-14,-20,.61)+
      rows(4,-29,[17,21,13],7,ink,1.9)+rows(-24,1,[39,46,30],7)+
      line("M-20 31h38",detail,1.5)+repeat(3,i=>disk(i*18-19,31,3.25,i===1&&active?signal:face,i===1&&active?signal:detail,1.35)),
      -1,active?face:top,4,5);
    return plate(-1,0,54,82,6,face)+identity(-18,-68,false)+
      animate("plate-slide",identity(5,-55,true))+
      stamp(line("M-10 0h20M2 -8l8 8 -8 8",signal,3.2),-1,34,-26,20);
  };
  const mentor=()=>{
    const course=line("M-30 -21h39",ink,2.5)+rows(-30,-12,[54,32],7,detail,1.7)+
      line("M-23 19l17-10 15 8 18-16",ink,2.3)+
      disk(-23,19,2.7,top)+disk(-6,9,2.7,top)+disk(9,17,2.7,top)+led(27,1,3.4);
    return plate(3,-11,24,72,4,face)+plate(4,-60,9,9,49,side)+
      upright(4,-81,85,65,course,-1,face,6)+
      person(-40,-5,1.07,true)+
      line("M-29 -35l26-33",ink,2)+disk(-3,-68,2,ink)+
      person(27,14,.87)+person(1,29,.76);
  };
  const products={
    core:chip, kadr:applicantFiles, niroo:bag, fori:pin, ahanroba:radar, moaref:people, pazira:contract,
    tavan:award, vaght:calendar, tik:shield, shafaf:coins, sohbat:video, jooya:mail, vitrin:resume,
    separ:ledger, masir:roadmap, tajrobe:mentor, jaryan:search
  };
  const product=products[data.id];
  const tasks={
    core: {
      "waiting": [bell, checklist, verified],
      "hiring-overview": [calendar, graph, board],
      "publish": [bag, board, mail],
      "screening": [resume, search, checklist],
      "pipeline": [people, board, graph],
      "plan-assistant": [talk, agent, roadmap],
      "checklist": [sheet, checklist, verified],
      "invitations": [people, mail, key],
      "followups": [calendar, bell, mail],
      "handoff": [board, bridge, resume],
      "broadcast": [notebook, mail, people],
      "bot": [phone, agent, talk],
      "notice": [bell, phone, mail],
      "calendar": [clock, calendar, video],
      "meetings": [people, video, calendar],
      "copilot": [talk, agent, checklist],
      "checks": [ledger, shield, verified],
      "destinations": [bell, bridge, phone],
      "vacancy-search": [bag, search, pin],
      "applicant-views": [people, board, resume],
      "queue-filter": [radar, checklist, clock],
      "execution-history": [terminal, ledger, clock],
      "automations": [clock, branch, agent],
      "own-agents": [chip, agent, key],
      "ai-guide": [notebook, agent, book],
      "home-brief": [bell, board, checklist],
      "keys-webhooks": [key, bridge, branch],
      "ai-limits": [agent, graph, coins],
      "member-change": [people, shield, key],
      "workspace-search": [database, search, board],
      "network-profile": [resume, lock, verified],
      "hire-usage": [coins, graph, ledger],
    },
    kadr: {
      "copilot-review": [board, agent, checklist],
      "job-drafts": [bag, notebook, board],
      "application-form": [resume, checklist, ledger],
      "publish-jobs": [notebook, bag, pin],
      "applicant-inbox": [mail, resume, people],
      "candidate-directory": [people, resume, board],
      "automation-rules": [clock, bell, mail],
      "application-pipeline": [people, board, bag],
      "screening-review": [resume, search, graph],
      "import-candidates": [sheet, database, resume],
      "browser-profiles": [search, resume, people],
      "interview-scorecards": [video, ledger, verified],
      "offer-approval": [sheet, contract, shield],
      "careers-site": [board, bag, people],
      "screening-quota": [resume, graph, coins],
    },
    niroo: {
      "project-review": [pin, board, graph],
      "new-hire": [people, bag, roadmap],
      "hires-list": [bag, search, roadmap],
      "work-plan": [bag, roadmap, checklist],
      "vacancy-budget": [bag, coins, ledger],
      "staffing": [pin, people, graph],
      "budget-approvals": [coins, contract, checklist],
      "ad-versions": [sheet, compare, board],
      "channel-setup": [branch, bridge, mail],
      "approval-controls": [people, lock, checklist],
      "shortlist": [people, checklist, resume],
      "interview-times": [calendar, clock, video],
      "candidate-decisions": [resume, shield, verified],
      "kadr-export": [board, bridge, bag],
      "team-permissions": [people, key, shield],
      "project-credits": [ledger, coins, graph],
    },
    fori: {
      "branch-review": [pin, graph, checklist],
      "branch-capacity": [pin, people, clock],
      "multi-branch-hiring": [pin, bag, people],
      "branch-ad-preview": [bag, phone, board],
      "posting-tasks": [bag, checklist, pin],
      "resume-application": [phone, notebook, verified],
      "staffing-gaps": [clock, graph, people],
      "saved-applicant-views": [resume, board, search],
      "shift-follow-up": [clock, bell, phone],
      "branch-calls": [pin, phone, talk],
      "reserve-interview": [phone, calendar, clock],
      "interview-attendance": [calendar, people, checklist],
      "applicant-decisions": [people, shield, checklist],
      "kadr-referral": [resume, bridge, bag],
      "offers-and-starts": [contract, calendar, people],
      "offer-review": [bag, contract, checklist],
      "action-review": [agent, shield, verified],
    },
    ahanroba: {
      "sourcing-review": [radar, agent, graph],
      "profile-capture": [search, resume, database],
      "resume-import": [sheet, database, people],
      "talent-bank": [database, resume, shield],
      "search-and-save": [resume, search, bag],
      "agent-mission": [roadmap, agent, radar],
      "talent-pools": [people, database, search],
      "campaign-draft": [people, notebook, mail],
      "campaign-approval": [mail, checklist, shield],
      "reply-triage": [mail, talk, board],
      "daily-follow-ups": [calendar, bell, mail],
      "kadr-handoff": [resume, bridge, board],
      "seat-allowance": [people, graph, ledger],
    },
    moaref: {
      "program-rules": [people, checklist, award],
      "program-terms": [sheet, contract, shield],
      "referable-jobs": [people, bag, search],
      "share-link": [phone, link, people],
      "direct-referral": [people, resume, mail],
      "referral-pipeline": [resume, board, graph],
      "review-queue": [people, checklist, clock],
      "reward-triage": [ledger, coins, people],
      "reward-approval": [coins, shield, verified],
      "payroll-batch": [people, ledger, coins],
      "appeals": [mail, search, shield],
    },
    pazira: {
      "hire-intake": [contract, resume, checklist],
      "manual-hire": [notebook, people, verified],
      "onboarding-calendar": [calendar, people, checklist],
      "change-first-day": [calendar, clock, contract],
      "first-week-assistant": [calendar, agent, roadmap],
      "week-one": [calendar, roadmap, people],
      "task-follow-up": [checklist, bell, people],
      "day-one-agenda": [clock, calendar, checklist],
      "document-review": [sheet, search, verified],
      "contract-review": [notebook, contract, verified],
      "equipment": [bag, packageBox, people],
      "check-ins": [calendar, talk, checklist],
      "probation": [people, graph, verified],
      "template-votes": [sheet, checklist, people],
    },
    tik: {
      "check-packages": [packageBox, shield, ledger],
      "employer-settings": [shield, clock, ledger],
      "create-request": [resume, notebook, mail],
      "track-request": [clock, board, bell],
      "read-report": [sheet, search, shield],
      "candidate-notice": [shield, mail, people],
      "dispute-finding": [resume, search, talk],
      "manage-consent": [phone, key, shield],
      "wallet-privacy": [database, lock, key],
      "selective-sharing": [shield, link, people],
      "verify-credential": [award, search, verified],
      "credential-file": [sheet, award, database],
    },
    sohbat: {
      "star-rehearsal": [notebook, talk, checklist],
      "practice-interview": [calendar, video, agent],
      "feedback-retry": [talk, ledger, roadmap],
      "practice-plan": [graph, roadmap, clock],
      "structured-kit": [bag, checklist, talk],
      "question-bank": [book, notebook, checklist],
      "interview-round": [people, calendar, video],
      "interview-invitations": [calendar, mail, people],
      "human-alternative": [agent, talk, people],
      "live-consent": [video, shield, key],
      "report-review": [video, search, verified],
      "fairness-review": [people, compare, graph],
    },
    shafaf: {
      "salary-distribution": [database, graph, coins],
      "salary-comparison": [bag, compare, coins],
      "offer-comparison": [contract, compare, coins],
      "pay-calculator": [coins, ledger, graph],
      "real-value": [clock, coins, graph],
      "account-preferences": [coins, bell, mail],
      "remote-pay": [pin, coins, bag],
      "share-pay": [coins, lock, graph],
      "anonymous-review": [shield, talk, lock],
      "interview-review": [talk, sheet, shield],
      "company-claim": [bag, shield, key],
      "company-reply": [board, talk, verified],
      "benchmark-coverage": [people, graph, radar],
    },
    tavan: {
      "compare-plans": [graph, compare, coins],
      "job-brief": [bag, notebook, checklist],
      "publish-assessment": [checklist, board, mail],
      "invite-candidates": [people, mail, checklist],
      "compare-results": [people, compare, graph],
      "review-queue": [sheet, checklist, people],
      "practice-progress": [notebook, roadmap, graph],
      "resume-attempt": [clock, notebook, checklist],
      "badge-privacy": [award, lock, shield],
      "workspace-roles": [people, shield, key],
      "badge-study-plan": [award, roadmap, calendar],
    },
    vaght: {
      "host-profile": [resume, video, people],
      "availability": [clock, calendar, pin],
      "event-types": [calendar, checklist, video],
      "calendar-conflicts": [calendar, compare, clock],
      "google-meet": [calendar, video, link],
      "managed-zoom": [people, video, clock],
      "jitsi-meet": [link, video, people],
      "existing-video-links": [video, link, checklist],
      "private-links": [key, link, lock],
      "host-bookings": [calendar, search, clock],
      "guest-changes": [calendar, people, bell],
    },
    vitrin: {
      "write-resume": [notebook, resume, verified],
      "import-file": [sheet, database, resume],
      "confirm-facts": [resume, checklist, shield],
      "improve-line": [sheet, notebook, agent],
      "check-resume": [sheet, search, resume],
      "match-job": [resume, compare, bag],
      "write-letter": [bag, notebook, mail],
      "make-file": [resume, sheet, packageBox],
      "share-link": [resume, link, lock],
      "send-by-email": [resume, mail, people],
      "publish-page": [resume, board, pin],
      "take-or-delete-data": [database, lock, key],
      "other-products": [resume, bridge, bag],
      "copilot-permissions": [agent, key, shield],
    },
    jooya: {
      "start": [resume, agent, bag],
      "hunt": [resume, radar, bag],
      "score-posting": [bag, graph, resume],
      "letter": [resume, notebook, mail],
      "approve": [mail, shield, verified],
      "cancel": [mail, lock, checklist],
      "send-yourself": [sheet, mail, people],
      "stop": [agent, lock, shield],
      "chat": [phone, talk, agent],
      "data": [database, lock, verified],
      "history": [ledger, clock, mail],
      "copilot-permissions": [agent, key, verified],
    },
    jaryan: {
      "search-jobs": [pin, search, bag],
      "check-posting": [bag, search, shield],
      "save-jobs": [search, bag, board],
      "create-alert": [search, bell, phone],
      "track-applications": [bag, board, checklist],
      "set-reminder": [bag, clock, bell],
      "other-sites": [pin, bridge, search],
      "bring-board": [clock, calendar, link],
      "calendar-feed": [board, bridge, people],
      "connect-products": [terminal, search, board],
      "browser-extension": [link, database, bag],
      "own-source": [link, branch, shield],
      "leave-jaryan": [people, lock, database],
      "your-data": [database, shield, key],
    },
    masir: {
      "choose-goal": [bag, roadmap, pin],
      "rate-skills": [checklist, graph, award],
      "read-gap": [resume, compare, graph],
      "make-roadmap": [pin, roadmap, calendar],
      "finish-milestone": [roadmap, award, checklist],
      "weekly-plan": [clock, calendar, notebook],
      "busy-week": [calendar, clock, checklist],
      "adapt-plan": [graph, branch, roadmap],
      "find-resources": [search, book, link],
      "compare-courses": [book, compare, award],
      "own-library": [sheet, book, database],
      "review-cards": [book, checklist, award],
      "join-cohort": [mail, people, calendar],
      "study-group": [book, talk, people],
      "run-cohort": [calendar, people, graph],
      "set-reminders": [clock, bell, notebook],
      "ask-assistant": [talk, agent, book],
      "your-data": [database, key, lock],
    },
    separ: {
      "review-contract": [sheet, contract, search],
      "negotiate": [contract, talk, checklist],
      "compare-offers": [contract, compare, bag],
      "ask-for-more": [coins, talk, contract],
      "compare-versions": [sheet, compare, verified],
      "letters": [notebook, mail, contract],
      "reminders": [clock, bell, ledger],
      "calculate-pay": [bag, coins, graph],
      "ask-question": [contract, talk, shield],
      "book-lawyer": [calendar, people, contract],
      "share-case": [contract, link, key],
      "lawyer-desk": [people, board, ledger],
      "approve-reference": [ledger, shield, verified],
      "your-data": [database, lock, verified],
    },
    tajrobe: {
      "find-mentor": [people, search, talk],
      "book-session": [clock, calendar, video],
      "prepare-session": [book, checklist, talk],
      "join-session": [calendar, video, people],
      "cancel-refund": [clock, coins, calendar],
      "ask-question": [notebook, talk, people],
      "group-session": [video, people, talk],
      "become-mentor": [resume, award, calendar],
      "mentor-hours-earnings": [clock, graph, coins],
      "privacy-safety": [lock, shield, people],
    },
  };
  const scenes={
    features:[[product,board,agent],["start","all","advanced"],[t("First task","اولین کار"),t("All guides","راهنماها"),t("AI workflow","گردش هوشمند")]],
    ai:[[talk,agent,product],["ask","run","review"],[t("Ask","درخواست"),t("Run","اجرا"),t("Check","بررسی")]],
    tools:[[branch,chip,checklist],["flows","classes","verify"],[t("Workflows","گردش کار"),t("Tools","ابزارها"),t("Verify","بررسی")]],
    access:[[key,shield,lock],["consent","scopes","decline"],[t("Consent","رضایت"),t("Permissions","دسترسی‌ها"),t("Decline","رد درخواست")]],
    connections:[[product,bridge,branch],["handoff","contract","events"],[t("Handoff","انتقال"),"API",t("Events","رویدادها")]],
    docker:[[terminal,docker,containers],["environment","start","verify"],[t("Checkout","مخزن"),"Docker",t("Services","سرویس‌ها")]],
    kubernetes:[[chart,kubernetes,cluster],["render","apply","resources"],[t("Helm chart","چارت هلم"),"Kubernetes",t(num(data.ops.components.length)+" workloads",num(data.ops.components.length)+" جزء")]],
    ansible:[[terminal,ansible,racks],["controller","check","publish"],[t("Controller","کنترل‌گر"),t("Playbook","پلی‌بوک"),t("Release","انتشار")]],
    infrastructure:[[tofu,chart,terraform],["preview","plan","preview"],["OpenTofu",t("Helm chart","چارت هلم"),"Terraform"]],
    vagrant:[[terminal,vagrant,containers],["host","guest","audit"],[t("Host","میزبان"),"Vagrant",t("Verify","بررسی")]],
    flux:[[branch,reconcile,checklist],["source","sync","inspect"],["Git",t("Reconcile","همگام‌سازی"),t("Inspect","بازبینی")]]
  };
  const [art,sections,names]=scenes[id]||[
    tasks[data.id]?.[id.slice(6)]||[product,board,verified],
    ["steps","example","verify"],[t("Steps","مراحل"),t("Example","مثال"),t("Result","نتیجه")]
  ];
  const stage=i=>rtl?2-i:i;
  const wire=d=>line(d,detail,1.3,"plate-wire")+line(d,signal,2.7,"plate-pulse");
  const route=wire("M112 173l120 -69.28 104 60.04 104 -60.04 120 69.28")+
    wire("M112 173l104 60.04 120 -69.28 120 69.28 104 -60.04");
  const hubs=[0,1,2].map(i=>{
    const x=112+stage(i)*224;
    const y=i===1?164:173;
    const scale=i===1?1.03:.93;
    const device=art[i]();
    return group(x,y,base(i===1?121:116)+animate("plate-lifted",device),scale,"plate-part");
  });
  return {
    viewBox:id==="kubernetes"?"0 -45 672 303":"0 -32 672 290",
    shapes:route+hubs.join(""),
    subjects:art.map(draw=>draw.name),
    names, sections
  };
}

function guideIllustration(input) {
  "use strict";
  const {data,id,t,jump}=input;
  const {viewBox,shapes,sections,names}=guideDrawing({...input,rtl:document.documentElement.lang==="fa"});
  const figure=document.createElement("figure");
  figure.className="chapter-art guide-plate";
  figure.dataset.scene=id;
  figure.setAttribute("aria-label",t("Explore this chapter","مرور این فصل"));
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");

  svg.setAttribute("viewBox",viewBox);
  svg.setAttribute("aria-hidden","true");
  svg.setAttribute("class","guide-art");
  svg.innerHTML=shapes;
  const caption=document.createElement("figcaption");
  const buttons=sections.map((section,i)=>{
    const button=document.createElement("button");
    button.type="button";
    button.textContent=names[i];
    button.onclick=()=>{
      if(id==="infrastructure" && i!==1){
        const key=i===0?"tofu":"terraform";
        document.querySelector('.engine-pick [data-engine="'+key+'"]')?.click();
      }
      jump(section);
    };
    caption.append(button);
    return button;
  });
  const parts=[...svg.querySelectorAll(".plate-part")];
  const active=(i,state)=> {
    parts[i].classList.toggle("chosen",state);
    buttons[i].classList.toggle("chosen",state);
  };
  parts.forEach((part,i)=>{

    let hovered=false,focused=false;
    const paint=()=>active(i,hovered||focused);
    for(const item of [part,buttons[i]]){
      item.onpointerenter=()=>{hovered=true;paint();};
      item.onpointerleave=item.onpointercancel=()=>{hovered=false;paint();};
    }
    buttons[i].onfocus=()=>{focused=true;paint();};
    buttons[i].onblur=()=>{focused=false;paint();};


    let pressed=null;
    part.addEventListener("pointerdown",event=>{
      pressed=null;
      if(!event.isPrimary || event.button!==0 || id!=="kubernetes" || i!==2)return;
      const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-workload]");
      if(hit && part.contains(hit))pressed=hit;
    });
    part.addEventListener("pointercancel",()=>{pressed=null;});
    part.addEventListener("click",event=>{
      const box=(event.detail && pressed) || event.target.closest("[data-workload]");
      pressed=null;
      if(box) document.querySelectorAll("#section-resources .unit-pick button")[Number(box.dataset.workload)]?.click();
      buttons[i].click();
    });
  });
  if(id==="kubernetes"){
    for(const element of svg.querySelectorAll("[data-workload]")){
      const key=data.ops.components[Number(element.dataset.workload)];
      const tip=document.createElementNS("http://www.w3.org/2000/svg","title");
      tip.textContent=key;
      element.append(tip);
      element.onpointerenter=()=>{buttons[2].textContent=key;};
      element.onpointerleave=()=>{buttons[2].textContent=names[2];};
    }
  }
  figure.append(svg,caption);
  return figure;
}

;

function renderManual(api) {
  "use strict";
  const { $, data, lang, fa, t, local, root, num, make, fold, route, command, showImage, catalog } = api;
  const {book, ops, chapters} = data;
  const name = data.name[lang];
  const screenTitle = t(name+" workspace", "محیط کار "+name);
  const circle = "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0";
  const paths = {
    language:"M3 5h12M9 3v2m3 0c-1 7-4 9-9 12M5 9c1 3 4 5 7 6m0 6 5-12 5 12m-8-4h6",
    home:"m3 10 9-7 9 7v10h-6v-6H9v6H3z",
    intro:"M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3zM12 7v14",
    features:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    ai:"M12 6V3h-2M4 6h16v14H4zM1.5 11v4m21-4v4M9 11v2m6-2v2m-5 3h4",
    tools:"M4 3h5v5H4zM15 16h5v5h-5zM9 5.5h8a3.25 3.25 0 0 1 0 6.5H7a3.25 3.25 0 0 0 0 6.5h8",
    access:"M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6",
    plans:"M2 6h20v13H2zM2 10h20M6 15h4",
    connections:"M11 6h-2a6 6 0 0 0 0 12h2m2-12h2a6 6 0 0 1 0 12h-2M8 12h8",
    library:"M4 4v16m5-16v16m5-15 6 14",
    docker:"m12 2 9 5-9 5-9-5zM3 7v10l9 5 9-5V7M12 12v10M7.5 4.5l9 5",
    kubernetes:"m12 1.8 8 4 2 8.6-5.6 7.1H7.6L2 14.4l2-8.6zM18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M12 4v16M4 12h16M6.4 6.4l11.2 11.2M6.4 17.6 17.6 6.4",
    ansible:circle+"M8 17l4-11 5 11-7-5",
    infra:"M5 17a4 4 0 1 1 1-8 6 6 0 0 1 12 0 4 4 0 1 1 1 8M10 12l-3 4 3 4m4-8 3 4-3 4",
    tofu:"M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M6 12v1m3 1v1",
    terraform:"M2 3l6 3v7l-6-3zM10 7l5 3v7l-5-3zM17 10l5-3v7l-5 3zM10 16l5 3v4l-5-3z",
    vagrant:"M2 6l4-3 3 2 3 9 3-9 3-2 4 3-6 14-4 2-4-2zM2 6l4 2 6 14 6-14 4-2",
    flux:"M6 3a3 3 0 1 1 0 6 3 3 0 1 1 0-6M6 9v6m0 0a3 3 0 1 1 0 6 3 3 0 1 1 0-6M15 6h-4m4 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0m3 3v2q0 7-9 7",
    system:"M3 2h18v6H3zM6 5h.1M12 8v4M6 16v-4h12v4M3 16h6v6H3zM15 16h6v6h-6z",
    api:"M8 3v5m8-5v5M6 8h12v4a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM12 17v4",
    page:"M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6",
    steps:"M3 6l2 2 4-5M3 13l2 2 4-5M3 20l2 2 4-5M13 6h8m-8 7h8m-8 7h8",
    check:circle+"M8 12l3 3 5-6",
    alert:"M12 3 1.5 21h21zM12 9v5m0 3h.1",
    play:circle+"M10 8v8l6-4z",
    search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
    people:"M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0m4-3a3.5 3.5 0 0 1 0 6.5m1 3a4 4 0 0 1 3.5 4v2",
    job:"M3 6h18v14H3zM9 6V3h6v3M3 11q9 5 18 0M12 12v3",
    feedback:"M3 4h18v13H9l-6 4zM7 9h10m-10 4h6",
    mail:"M3 5h18v14H3zM3 6l9 7 9-7",
    calendar:"M4 5h16v16H4zM8 2v5m8-5v5M4 10h16m-12 5h.1m4 0h.1m4 0h.1",
    time:circle+"M12 7v5l4 2",
    stats:"M4 3v17h17M8 16v-5m5 5V5m5 11V9",
    flag:"M5 22V3m0 1q4-3 8 0t7 0v10q-3 3-7 0t-8 0",
    edit:"M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5",
    key:"M14 14a6 6 0 1 0-4-4l-8 8v4h4v-3h3v-3h3zM16.5 7.5h.1",
    bell:"M4 17h16c-4-3 1-13-8-13S8 14 4 17M12 2v2m-2 16q2 3 4 0",
    next:"M4 12h16m-7-7 7 7-7 7",
    back:"M20 12H4m7-7-7 7 7 7",
    open:"M6 18 18 6M8 6h10v10",
    down:"m6 9 6 6 6-6",
    erase:"M3 14 14 3a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3L11 20H7l-4-4a1.4 1.4 0 0 1 0-2ZM8 9l8 8m-7 3h12",
    download:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    copy:"M8 8h12v13H8zM4 16V3h12",
    close:"M6 6l12 12M18 6 6 18",
    zoom:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6M7 10h6m-3-3v6",
    code:"m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
    sort:"M3 6h9m4 0h5M3 12h3m4 0h11M3 18h11m4 0h3M12 4h4v4h-4zM6 10h4v4H6zM14 16h4v4h-4z",
  };
  function icon(id, size=18) {
    const ns="http://www.w3.org/2000/svg";
    const el=document.createElementNS(ns,"svg"), path=document.createElementNS(ns,"path");
    el.setAttribute("viewBox","0 0 24 24");
    el.setAttribute("aria-hidden","true");
    el.setAttribute("width",size);
    el.setAttribute("height",size);
    el.classList.add("manual-icon");
    if(["open","back","next"].includes(id)) el.classList.add("arrow");
    path.setAttribute("d",paths[id] || paths.page);
    el.append(path);
    return el;
  }
  const kinds = [
    [/copilot|assistant|ai-|bot|agent/,"ai"],
    [/calendar|agenda|book|availability|meeting|zoom|jitsi|google-|video|event|reschedule|interview-time/,"calendar"],
    [/approv|decision|review|consent|verify|access|claim|privacy|permission|dispute|appeal|request|exclusion/,"access"],
    [/email|invit|campaign|broadcast|letter|reply|channel|outreach|share-link/,"mail"],
    [/pay|reward|budget|billing|credit|quota|plan$|seat|price|offer-comparison|real-value/,"plans"],
    [/search|filter|views|find-|hunt|compare|lookup|import/,"search"],
    [/connection|other-|handoff|kadr-|transfer|integrat|export/,"connections"],
    [/key|role|network-profile|private-link/,"key"],
    [/check|task|practice|milestone|score|assess|submit|badge/,"steps"],
    [/publish|job|hire|vacancy|project|branch|careers|staffing|hiring/,"job"],
    [/question|practice|comment|chat|ask-|interview|mentor|session|rehearsal|discuss/,"feedback"],
    [/candidate|profile|member|team|applican|referr|pool|cohort|people/,"people"],
    [/report|benchmark|distribution|history|progress|compare|insight|activity/,"stats"],
    [/time|follow|date|schedule|waiting|day-|week|expire/,"time"],
    [/notice|alert|destinations|remind/,"bell"],
    [/goal|start|choose|roadmap|first/,"flag"],
    [/edit|improve|new-|create|write|draft|record/,"edit"],
    [/workflow|pipeline|automations|program|steps/,"tools"],
  ];
  const glyph = id => kinds.find(([re])=>re.test(id))?.[1] || "page";
  const node = (tag, cls, ...children) => {
    const el=make(tag);
    if(cls) el.className=cls;
    el.append(...children);
    return el;
  };
  const label = (id, text, tag="span", cls="") => node(tag,cls,icon(id),make("span",text));
  const mono = value => {const code=make("code",value);code.dir="ltr";return code;};
  const a = (href,text,sign,cls="manual-link") => {
    const link=sign ? label(sign,text,"a",cls) : node("a",cls,make("span",text));
    link.href=href;
    return link;
  };
  function ref(section,text,sign,id,product=data.id) {
    const url = new URL(route(section,id));
    if (product !== data.id) url.searchParams.set("product",product);
    const link=a(url.href,text,sign);
    link.dataset.manualLink="";
    link.append(icon("open",16));
    return link;
  }
  function chapterHref(code, page="tour") {
    if(data.combined) return code+"-"+lang+".html?theme="+root.dataset.theme+"#"+page;
    if(data.suite) return "guide-"+code+".html?lang="+lang+"&theme="+root.dataset.theme+"#"+page;
    return "#"+page;
  }
  const mapped = new Map(chapters.map(ch=>[ch.id,ch]));
  const chapterWords = ch => [...ch.en,...ch.fa,...ch.tip,...ch.case.example,...ch.case.check,...ch.case.api,...ch.case.tools].join(" ");
  const featurePages = chapters.map((ch,i)=>["guide/"+ch.id,ch[lang][0],glyph(ch.id),chapterWords(ch),i]);
  const topics = [
    [t("Start here","شروع کار"),[
      ["tour",t("Overview","معرفی محصول"),"home"],
      ["steps",t("Quick start","شروع سریع"),"play"],
      ["features",t("All features","همهٔ امکانات"),"features","handbook راهنما امکانات"],
    ]],
    [t("AI and automation","هوش مصنوعی و خودکارسازی"),[
      ["ai",t("Use the AI assistant","کار با دستیار هوشمند"),"ai","AI Copilot prompt instructions نمونه درخواست عامل هوش مصنوعی"],
      ["tools",t("Workflows and MCP","گردش کار و MCP"),"tools",data.tools.map(r=>r[1]).join(" ")+" tools ابزارها"],
      ["access",t("Consent and approvals","رضایت و تأییدها"),"access",data.scopes.map(r=>r.name).join(" ")+" امنیت دسترسی permissions"],
    ]],
    [t("Feature guides","راهنمای امکانات"),featurePages],
    [t("Setup and operations","نصب و راه‌اندازی"),[
      ["system",t("System design","معماری سیستم"),"system","design architecture طراحی معماری"],
      ["docker",t("Docker Compose","نصب با داکر"),"docker","install setup راه‌اندازی نصب compose"],
      ["kubernetes",t("Kubernetes and Helm","کوبرنتیز و هلم"),"kubernetes","helm kubernetes k8s requests CPU RAM estimate planning capacity replica pods deployment برآورد منابع حافظه "+ops.components.join(" ")],
      ["ansible",t("Ansible releases","انتشار با انسیبل"),"ansible","ansible playbook کنترل انتشار"],
      ["infrastructure",t("OpenTofu and Terraform","اوپن‌توفو و ترافورم"),"infra","infrastructure release pipeline IaC tofu terraform plan provider HCL state زیرساخت"],
      ["vagrant",t("Vagrant lab","آزمایشگاه وگرنت"),"vagrant","virtualbox Vagrant QEMU Ubuntu Debian linux ماشین مجازی"],
      ["flux",t("GitOps with Flux","گیت‌آپس با فلاکس"),"flux","GitOps FluxCD Kubernetes GitRepository HelmRelease git sync همگام‌سازی"],
    ]],
    [t("Developers","توسعه‌دهندگان"),[
      ["connections",t("Integrations and events","اتصال‌ها و رویدادها"),"connections","webhook events API integrations "+[...data.publishes,...data.consumes,...data.webhooks].join(" ")],
      ["library",t("API reference","مرجع API"),"api","endpoints developer عملکرد توسعه‌دهنده "+data.api.map(op=>op[1]).join(" ")]
    ]],
  ];
  const pages = new Map(topics.flatMap(([group,entries])=>entries.map(entry=>[entry[0],{group,entry}])));
  const deep = id=>pages.has(id)&&!["tour","system","steps","library"].includes(id);
  const layout=$("reader"), overview=$("overview"), drawer=$("chapters"), find=$("find-topic");
  const toggle=$("chapters-toggle"), close=$("drawer-close"), veil=$("veil"), bar=$("rail-list");
  const compact=matchMedia("(max-width: 960px)");
  const drawerLabel=t("Guide chapters","فصل‌های راهنما");
  const findLabel=t("Search the docs","جست‌وجوی مستندات");
  drawer.ariaLabel=toggle.ariaLabel=drawerLabel;
  find.placeholder=find.ariaLabel=$("mobile-find").ariaLabel=findLabel;
  close.ariaLabel=t("Close menu","بستن فهرست");
  let activePage="tour", target, pending, savedOpener;
  const rows=[], groups=[];
  for (const [title,entries] of topics) {
    const group=make("details");
    const summary=node("summary","",make("span",title),icon("down",15));
    group.open=true;
    group.append(summary);
    groups.push(group);
    for(const [id,text,sign,keywords] of entries){
      const anchor=a("#"+id,text,sign,"chapter-link");
      const badge=({features:chapters.length,library:data.api.length,tools:data.flows.length})[id];
      if(badge) anchor.append(make("small",num(badge)));
      group.append(anchor);
      rows.push({anchor,id,group,terms:fold([id,title,text,keywords||""].join(" "))});
    }
    bar.append(group);
  }
  const noTopics=node("p","empty-topic",t("No matching chapters. Try a role, tool or product action.","فصلی پیدا نشد. نام نقش، ابزار یا اقدام را امتحان کنید."));
  noTopics.hidden=true;
  bar.append(noTopics);
  function setDrawer(open, focus=false, opener=document.activeElement) {
    const shown=open&&compact.matches;
    if(shown && !drawer.classList.contains("visible")) savedOpener=opener;
    drawer.classList.toggle("visible",shown);
    toggle.setAttribute("aria-expanded",String(shown));
    $("mobile-find").setAttribute("aria-expanded",String(shown));
    veil.hidden=!shown;
    document.querySelector("header").inert=shown;
    $("content").inert=shown;
    document.body.classList.toggle("drawer-open",shown);
    if(shown){
      const current=bar.querySelector("a[aria-current]");
      if(current)revealChapter(current);
    }
    if(focus) (open ? find : savedOpener || toggle).focus({preventScroll:true});
  }
  $("mobile-find").setAttribute("aria-controls",drawer.id);
  $("mobile-find").setAttribute("aria-expanded","false");
  toggle.onclick=$("mobile-find").onclick=event=>setDrawer(true,true,event.currentTarget);
  close.onclick=veil.onclick=()=>setDrawer(false,true);
  compact.addEventListener("change",()=>setDrawer(false));
  find.addEventListener("input",()=>{
    const terms=fold(find.value).split(/\s+/);
    let n=0;
    for(const item of rows){
      item.anchor.hidden=!terms.every(term=>item.terms.includes(term));
      if(!item.anchor.hidden)n++;
    }
    for(const group of groups){
      group.hidden=!group.querySelector("a:not([hidden])");
      if(find.value) group.open=true;
    }
    noTopics.hidden=n>0;
    $("rail-count").textContent=t(num(n)+" matching pages",num(n)+" صفحه پیدا شد");
    bar.scrollTop=0;
  });
  function resetFind() {
    if(find.value) {
      find.value="";
      find.dispatchEvent(new Event("input"));
    }
  }
  drawer.addEventListener("click",event=>{
    const link=event.target.closest("a");
    if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    setDrawer(false);
    resetFind();
    if(link.hash===location.hash) navigate(true);
  });
  find.onkeydown=event=>{
    if(event.isComposing)return;
    const first=bar.querySelector("a:not([hidden])");
    if(event.key==="Enter" && first) {event.preventDefault();first.click();}
    if(event.key==="ArrowDown" && first) {event.preventDefault();first.focus();}
  };
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.isComposing||$("full").open)return;
    if(event.key==="Escape" && drawer.contains(event.target)) {
      event.preventDefault();
      if(find.value){resetFind();find.focus();}
      else if(compact.matches)setDrawer(false,true);
      else $("content").focus({preventScroll:true});
      return;
    }
    if(event.key==="Tab" && !veil.hidden) {
      const nodes=[find,close,...bar.querySelectorAll("details:not([hidden]) > summary,details[open]:not([hidden]) > a:not([hidden])")];
      if(event.shiftKey && document.activeElement===find){event.preventDefault();nodes.at(-1).focus();}
      else if(!event.shiftKey && document.activeElement===nodes.at(-1)){event.preventDefault();find.focus();}
      return;
    }
    const slash=event.key==="/"&&!event.metaKey&&!event.ctrlKey&&!event.altKey;
    const shortcut=(event.ctrlKey||event.metaKey)&&!event.altKey&&(event.code==="KeyK"||event.key.toLowerCase()==="k");
    if(!shortcut&&(!slash||event.target.closest?.("input,select,textarea,[contenteditable]")))return;
    event.preventDefault();
    if(slash && !overview.hidden && (event.target.closest?.("#library,#commands") || activePage==="library")){
      $("query").focus();
      $("query").select();
    } else {
      setDrawer(true,true);
      find.select();
    }
  });

  function copyBlock(parent, text, title, type) {
    const box=command(text,parent,title,type);
    box.querySelector("button").prepend(icon("copy",15));
  }
  function note(parent,title,text,sign="alert") {
    const el=node("div","watch",label(sign,title,"strong"),make("p",text));
    parent.append(el);
    return el;
  }
  function nextLink(id,title,cls="route-row") {
    const [,text,sign]=pages.get(id).entry;
    const link=a("#"+id,title||text,sign,cls);
    link.append(icon("next",16));
    return link;
  }
  function embedScreen(parent, image=data.workspace, caption=screenTitle) {
    const picture=make("img");
    picture.src=image;
    picture.loading="lazy";
    picture.alt=caption;
    const control=node("button","preview",picture);
    control.type="button";
    control.ariaLabel=t("Enlarge ","نمای بزرگ ")+caption;
    control.onclick=()=>showImage(control,image,caption);
    const fig=node("figure","shot",control,node("figcaption","",icon("zoom",16),make("span",caption)));
    parent.append(fig);
  }
  function list(parent,values,ordered=true) {
    const container=make(ordered?"ol":"ul");
    container.className=ordered?"step-list":"bullet-list";
    values.forEach((entry,i)=>{
      const mark=ordered?make("span",num(i+1)):icon("check",17);
      mark.setAttribute("aria-hidden","true");
      container.append(node("li","",mark,node("div","",entry)));
    });
    parent.append(container);
    return container;
  }
  function lines(text) {
    return text.split(/(?<=[.!?؟])\s+(?=[A-Z0-9\u0600-\u06FF«])/u);
  }
  function card(id,description){
    const [,title,sign]=pages.get(id).entry;
    const headline=node("span","card-heading",icon(sign,20),make("strong",title),icon("next",16));
    const link=node("a","card-link",headline,make("span",description));
    link.href="#"+id;
    return link;
  }
  function getHelp(text) {
    return text.trim().length>141 ? text.slice(0,138).replace(/\s+\S*$/,"")+"…" : text;
  }
  const grid=() => node("div","chapter-grid");
  function changePage(title,entry,lead){
    window.ResanaArt?.release(layout);
    layout.replaceChildren();
    document.title=title+" · "+name;
    const article=node("article","read-page");
    const sectionNav=node("aside","outline");
    sectionNav.ariaLabel=t("On this page","در این صفحه");
    const toc=node("div","toc",make("strong",sectionNav.ariaLabel));
    sectionNav.append(toc);
    const crumb=node("div","crumbs",a("#tour",name,"home",""),icon("next",14),make("span",entry.group));
    if(entry.entry[0].startsWith("guide/")){
      crumb.lastChild.replaceWith(a("#features",entry.group,null,""));
    }
    const heading=make("h1",title);
    heading.tabIndex=-1;
    const intro=node("div","read-title",heading,make("p",lead));
    const head=node("div","page-head",intro);
    head.append(guideIllustration({data,id:entry.entry[0],t,num,jump:key=>{
      const area=sections.find(([section])=>section.id==="section-"+key);
      area?.[1].click();
    }}));
    article.append(crumb,head);
    layout.append(article,sectionNav);
    const sections=[];
    function section(id,sign,title) {
      const h=label(sign,title,"h2");h.tabIndex=-1;
      const area=node("section","chapter-section",h);
      area.id="section-"+id;
      article.append(area);
      const button=make("button",title);
      button.type="button";
      button.onclick=()=>{
        h.focus({preventScroll:true});
        area.scrollIntoView({block:"start"});
      };
      toc.append(button);
      sections.push([area,button]);
      return area;
    }
    function finish(id,previous,next){
      const nav=node("div","turn-pages");
      for(const [to,desc,sign] of [[previous,t("Previous","قبلی"),"back"],[next,t("Next","بعدی"),"next"]]){
        if(!to)continue;
        const link=node("a","",label(sign,desc,"small"),make("strong",pages.get(to).entry[1]));
        link.href="#"+to;
        nav.append(link);
      }
      article.append(nav);
      const related = node("div","outline-links");
      related.append(nextLink(id==="ai"?"tools":"ai"),nextLink(id==="kubernetes"?"ansible":"kubernetes"),nextLink("library"));
      sectionNav.append(related);
      target=sections;
    }
    return {article,section,finish};
  }

  const reviewedSteps=new Map();
  function stepReview(parent,id,values) {
    const key=lang+"/"+id;
    if(!reviewedSteps.has(key))reviewedSteps.set(key,new Set());
    const reviewed=reviewedSteps.get(key);
    const summary=node("span","read-count");
    summary.setAttribute("role","status");
    const reset=label("back",t("Reset","از نو"),"button");
    reset.type="button";
    const progress=make("progress");
    progress.max=values.length;
    progress.ariaLabel=t("Guide steps reviewed","گام‌های مرورشده در راهنما");
    const controls=node("div","review-meter",summary,progress,reset);
    const entries=node("ol","review-steps");
    const items=values.map((value,index)=>{
      const field=make("input");
      field.type="checkbox";
      field.checked=reviewed.has(index);
      const count=node("span","step-count",make("span",num(index+1)),icon("check",15));
      count.setAttribute("aria-hidden","true");
      const text=make("span",value);
      const line=node("label","",field,count,text);
      field.addEventListener("change",()=>{
        if(field.checked)reviewed.add(index);
        else reviewed.delete(index);
        update();
      });
      entries.append(node("li","",line));
      return field;
    });
    function update(){
      progress.value=reviewed.size;
      summary.textContent=t(num(reviewed.size)+" of "+num(values.length)+" reviewed",
        num(reviewed.size)+" از "+num(values.length)+" گام مرور شد");
      reset.disabled=!reviewed.size;
    }
    reset.onclick=()=>{
      reviewed.clear();
      for(const item of items)item.checked=false;
      items[0]?.focus({preventScroll:true});
      update();
    };
    update();
    const notice=node("small","review-local",icon("intro",15),make("span",
      t("Check steps as you read. Marks stay in this guide until you reload.",
        "هر گام را پس از خواندن علامت بزنید. علامت‌ها فقط تا بارگذاری دوباره در همین راهنما می‌مانند.")));
    parent.append(controls,entries,notice);
  }
  const toolIndex=new Map(data.tools.map(row=>[row[1],row]));
  function referenceLinks(area,example) {
    const paths=node("div","feature-paths");
    for(const operation of example.api){
      const [verb,path]=operation.split(" ");
      const link=ref("api",verb,"code",verb.toLowerCase()+" "+path);
      link.querySelector("span").className="verb";
      link.insertBefore(mono(path),link.lastChild);
      paths.append(link);
    }
    for(const name of example.tools){
      const [kind,,gated]=toolIndex.get(name);
      const link=ref("tools","MCP","ai",kind+" "+name);
      link.querySelector("span").className="verb";
      link.insertBefore(mono(name),link.lastChild);
      const mode=gated?t("Requires activation","نیازمند فعال‌سازی"):toolLabels[kind]||kind;
      link.insertBefore(make("small",mode),link.lastChild);
      paths.append(link);
    }
    area.append(make("p",t(
      "Open an operation for its parameters and responses, or inspect a tool’s inputs. Access depends on the active account and the connected product.",
      "با انتخاب یک مسیر، پارامترها و پاسخ‌ها را ببینید یا ورودی‌های ابزار را بررسی کنید. دسترسی به حساب فعال و محصول متصل بستگی دارد."
    )),paths);
  }
  function feature(entry) {
    const id=entry.entry[0], index=entry.entry[4], row=mapped.get(id.slice(6));
    const [title,before,doing,after]=row[lang];
    const {section,finish}=changePage(title,entry,before);
    const steps=section("steps","steps",t("How to do it","مراحل انجام"));
    stepReview(steps,id,lines(doing));
    const practice=section("example","play",t("Worked example","نمونهٔ عملی"));
    practice.append(make("p",local(row.case.example)));
    const details=node("details","example-outcome");
    const reveal=node("summary","",icon("check"),make("span",t("What should you see?","چه نتیجه‌ای باید ببینید؟")),icon("down",16));
    details.append(reveal, make("p",local(row.case.check)));
    practice.append(details);
    const verify=section("verify","check",t("Verify the result","بررسی نتیجه"));
    verify.append(make("p",after));
    note(verify,t("What to watch for","نکتهٔ کاربردی"),local(row.tip));
    if(row.case.api.length || row.case.tools.length){
      const reference=section("interfaces","code",t("API and tools for this task","رابط‌ها و ابزارهای این کار"));
      referenceLinks(reference,row.case);
    }
    const see=section("workspace","features",t("Find your way around "+name,"آشنایی با محیط "+name));
    see.append(make("p",local(data.data)));
    embedScreen(see);
    const links=section("related","connections",t("Keep exploring","در ادامه"));
    const actions=grid();
    const other=chapters[(index+1)%chapters.length];
    actions.append(card("guide/"+other.id,getHelp(other[lang][1])),card("ai",getHelp(local(book.prompt))));
    links.append(actions,ref("handbook",t("Open the reference entry","نمایش مدخل در مرجع"),"intro",row.id));
    finish(id,index?featurePages[index-1][0]:"features",featurePages[index+1]?.[0]||"connections");
  }
  function inputSearch(title,callback){
    const field=make("input");
    field.type="search";
    field.placeholder=field.ariaLabel=title;
    field.autocomplete="off";
    field.oninput=()=>callback(fold(field.value).split(/\s+/));
    const wrapper=node("label","filter-search",icon("search"),field);
    return wrapper;
  }
  function featureIndex(entry) {
    const {section,finish}=changePage(entry.entry[1],entry,local(book.hook));
    const start=section("start","play",t("Try a first task","اولین کار را امتحان کنید"));
    start.append(make("p",local(book.example)));
    const line=node("div","first-route");
    data.tour.forEach((ch,i)=>{
      if(i)line.append(icon("next",16));
      line.append(a("#guide/"+ch.id,ch[lang][0],glyph(ch.id)));
    });
    start.append(line);
    const all=section("all","library",t("Browse all "+num(chapters.length)+" guides","مرور "+num(chapters.length)+" راهنما"));
    const entries=grid(), result=node("p","search-status");
    result.setAttribute("role","status");
    const items=chapters.map(ch=>{
      const link=card("guide/"+ch.id,getHelp(ch[lang][1]));
      entries.append(link);
      return {link,text:fold(chapterWords(ch))};
    });
    const field=inputSearch(t("Find a feature or a question…","نام قابلیت یا پرسش را بنویسید…"),terms=>{
      let count=0;
      for(const {link,text} of items){
        link.hidden=!terms.every(word=>text.includes(word));
        if(!link.hidden)count++;
      }
      result.textContent=count?num(count)+" "+t("guides","راهنما"):t("No matches. Try a shorter term.","نتیجه‌ای پیدا نشد. واژهٔ کوتاه‌تری را امتحان کنید.");
    });
    all.append(field,result,entries);
    const last=section("advanced","ai",t("Plan a workflow with AI","برنامه‌ریزی با هوش مصنوعی"));
    last.append(make("p",local(book.checkpoint)),nextLink("ai"));
    finish("features","tour",featurePages[0][0]);
  }
  function stepsFor(parent,flow) {
    const details=node("div","flow-meta",mono(flow.agent),make("span",flow.model?
      t("Includes model output","شامل پاسخ مدل"):t("Tool sequence","توالی ابزارها")));
    parent.append(details);
    if(flow.inputs?.length){
      const block=label("edit",t("Inputs","ورودی‌ها"),"div","tokens");
      for(const input of flow.inputs)block.append(mono(input));
      parent.append(block);
    }
    const out=list(parent,flow.steps.map(tool=>{
      const code=tool.split(".")[0];
      const match=data.tools.find(row=>row[1]===tool);
      const block=node("div","tool-line",mono(tool));
      if(match) {
        const l=ref("tools",toolLabels[match[0]]||match[0],"api",match[0]+" "+tool);
        l.ariaLabel=t("Inspect tool ","مشاهدهٔ ابزار ")+tool;
        block.append(l);
      } else {
        const other=data.compare.find(([c])=>c===code);
        if(other && (data.combined||data.suite)){
          const link=a(chapterHref(code,"tools"),other[1][lang],"connections");
          link.dataset.manualLink="";
          block.append(link);
        } else block.append(make("span",other?.[1][lang]||code));
      }
      return block;
    }));
    out.classList.add("flow-tools");
    parent.append(ref("workflows",t("Read the workflow definition","دیدن جزئیات گردش کار"),"tools",flow.id));
  }
  const toolLabels={
    read:t("Read","خواندن"),
    write:t("Write","ثبت تغییر"),
    outward:t("External action","اقدام بیرونی"),
    critical:t("Critical action","اقدام حساس")
  };
  function assistant(entry) {
    const task=data.flows.find(flow=>flow.id===book.flow);
    const {section,finish}=changePage(entry.entry[1],entry,local(book.example));
    const ask=section("ask","feedback",t("Start a conversation","شروع گفت‌وگو"));
    ask.append(make("p",t("Open Copilot in the intended account and check the workspace. Try this request with a record you can inspect. Use the output as a draft for your review.",
      "دستیار را در حساب مدنظر باز کنید و فضای کار را ببینید. درخواست زیر را با پرونده‌ای که می‌توانید بررسی کنید امتحان کنید. پاسخ اولیه را پیش از استفاده بخوانید.")));
    copyBlock(ask,local(book.prompt),t("Example request","درخواست نمونه"),"prompt");
    const flow=section("run","tools",task.title[lang]);
    flow.append(make("p",t("For a repeatable starting point, choose this registered workflow. Its preview lists the tools and inputs in order. Check the values before you start.",
      "برای شروع قابل تکرار، این گردش کار ثبت‌شده را انتخاب کنید. ترتیب ابزارها و ورودی‌ها در پیش‌نمایش دیده می‌شود. پیش از شروع مقادیر را بررسی کنید.")));
    stepsFor(flow,task);
    const review=section("review","access",t("Read the evidence","بررسی شواهد"));
    list(review,[local(book.checkpoint),
      t("Open the tool result and the original record. Look for missing sources, a different account or an earlier time window.",
        "خروجی ابزار و پروندهٔ اصلی را باز کنید. منبع غایب، حساب اشتباه و بازهٔ زمانی قدیمی را بررسی کنید."),
      t("If an approval appears, check the recipient, proposed change and cost. Decline an inaccurate request and ask for a corrected proposal.",
        "اگر تأیید خواسته شد، گیرنده، تغییر و هزینه را ببینید. درخواست اشتباه را رد کنید و پیشنهاد اصلاح‌شده بخواهید."),
      t("Read the final receipt before repeating a write. A draft, an approval and a completed action are different states.",
        "پیش از تکرار تغییر، رسید نهایی را بخوانید. پیش‌نویس، تأیید و اجرای کامل سه وضعیت جدا هستند.")]);
    const service=section("provider","system",t("Connect a model","اتصال مدل"));
    service.append(make("p",t("Configure the model gateway on the server that runs the assistant. Keep provider keys out of browser variables and repository files. In a Core-connected deployment, check the organization’s AI allowance and the delegated scopes of the signed-in member.",
     "درگاه مدل را روی سرور دستیار تنظیم کنید. کلید ارائه‌دهنده را در متغیرهای مرورگر یا فایل مخزن ننویسید. در استقرار متصل به هسته، بودجهٔ هوش مصنوعی سازمان و دسترسی‌های واگذارشده به عضو را بررسی کنید.")));
    note(service,t("Free-model evaluation","آزمون مدل رایگان"),t("For a zero-cost trial, select a permitted model with current zero pricing. Check the model ID, usage and cost receipt for each call. If pricing is missing, stop and inspect the run before treating it as free.",
      "برای آزمون بدون هزینه مدلی مجاز با قیمت فعلی صفر انتخاب کنید. شناسهٔ مدل، مصرف و رسید هزینه را برای هر فراخوانی بخوانید. اگر قیمت معلوم نیست، اجرای کار را متوقف و رسید را بررسی کنید."),"plans");
    const retry=section("retry","time",t("When a run stops","اگر اجرا متوقف شد"));
    retry.append(make("p",t("A missing permission, a disconnected product or a model timeout needs a different response. Review access first. Open the product to confirm whether a record was saved. If the model is unavailable, continue from the original page and keep the existing draft.",
      "کمبود مجوز، قطع ارتباط محصول و تأخیر مدل راه‌حل یکسان ندارند. ابتدا دسترسی را ببینید. برای بررسی ثبت تغییر، محصول را باز کنید. اگر مدل پاسخ نمی‌دهد، از همان صفحه و با پیش‌نویس موجود ادامه دهید.")));
    retry.append(nextLink("guide/"+data.tour[0].id));
    finish("ai","features","tools");
  }
  function toolBrowser(entry){
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "See which tools each registered workflow uses. Open the MCP reference for exact input names, types and required fields.",
      "ابزارهای هر گردش کار ثبت‌شده را ببینید. برای نام دقیق ورودی‌ها، نوع و موارد الزامی، مرجع MCP را باز کنید."));
    const choose=section("flows","tools",t("Choose a workflow","انتخاب گردش کار"));
    const control=make("select"), path=node("div","flow-panel");
    const selected=new URL(location.href).searchParams.get("workflow");
    const fallback=data.flows.some(x=>x.id===selected)?selected:book.flow;
    control.ariaLabel=t("Workflow","گردش کار");
    for(const row of data.flows)control.append(new Option(row.title[lang],row.id,false,row.id===fallback));
    const setFlow=()=>{
      const flow=data.flows.find(v=>v.id===control.value);
      path.replaceChildren();
      stepsFor(path,flow);
      const url=new URL(location.href);
      if(flow.id===book.flow)url.searchParams.delete("workflow");
      else url.searchParams.set("workflow",flow.id);
      try {history.replaceState(null,"",url);} catch { /* Offline file view. */ }
    };
    choose.append(node("label","choice",icon("tools"),control),path);
    control.onchange=setFlow;
    setFlow();
    const tools=section("classes","api",t("Inspect "+num(data.tools.length)+" registered tools","بررسی "+num(data.tools.length)+" ابزار ثبت‌شده"));
    tools.append(make("p",t("Tool registration describes what this product implements. Availability in a conversation also depends on the agent, workspace, permissions and consent.",
      "ثبت ابزار، توان محصول را مشخص می‌کند. دسترسی در گفت‌وگو به دستیار، فضای کار، مجوزها و رضایت فرد هم وابسته است.")));
    const filters=node("div","categories"), out=node("div","object-list");
    const status=node("div","search-status");
    status.setAttribute("role","status");
    let current="",words=[""],limit=10;
    const more=make("button",t("Show more tools","ابزارهای بیشتر"));
    more.className="manual-link";
    more.prepend(icon("down"));
    const fields=new Map();
    const paint=()=>{
      const items=data.tools.filter(([kind,id])=>(!current||current===kind)&&words.every(word=>fold(id).includes(word)));
      status.textContent=items.length?num(items.length)+" "+t("matching tools","ابزار پیدا شد"):t("No matching tools. Clear the search or choose another action.","ابزاری پیدا نشد. جست‌وجو را پاک یا نوع دیگری را انتخاب کنید.");
      fields.forEach((button,id)=>button.setAttribute("aria-pressed",String(id===current)));
      out.replaceChildren();
      for(const [kind,id,gated] of items.slice(0,limit)){
        const link=ref("tools","", "code",kind+" "+id);
        link.querySelector("span").replaceWith(mono(id));
        link.insertBefore(make("small",gated?t("Requires activation","نیازمند فعال‌سازی"):toolLabels[kind]),link.lastChild);
        out.append(link);
      }
      more.hidden=items.length<=limit;
    };
    const searchBox=inputSearch(t("Filter tool names","فیلتر نام ابزار"),terms=>{words=terms;limit=10;paint();});
    for(const [id,label] of Object.entries({"":t("All","همه"),...toolLabels})){
      if(id && !data.tools.some(v=>v[0]===id))continue;
      const button=make("button",label);
      button.prepend(icon(({read:"search",write:"edit",outward:"open",critical:"access"})[id]||"features",15));
      button.onclick=()=>{current=id;limit=10;paint();};
      fields.set(id,button);
      filters.append(button);
    }
    more.onclick=()=>{const first=limit;limit+=20;paint();out.children[first]?.focus();};
    tools.append(searchBox,filters,status,out,more);
    paint();
    const verify=section("verify","check",t("Check one tool call","بررسی یک فراخوانی"));
    verify.append(make("p",local(book.checkpoint)),ref("tools",t("Open tool schemas","باز کردن مشخصات ابزارها"),"code"));
    finish("tools","ai","access");
  }

  function permissions(entry) {
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Choose who can see a record, who can ask for a change and who can approve it. Check all three against the same account.",
      "مشخص کنید چه کسی می‌تواند پرونده را ببیند، تغییر بخواهد و آن را تأیید کند. هر سه را با همان حساب بررسی کنید."));
    const rights=section("consent","key",t("Read the consent screen","خواندن صفحهٔ رضایت"));
    rights.append(make("p",local(book.connect)));
    const instructions={
      core:t("For a role proposal in Hire Copilot, verify the member ID, old and new roles and the named manager. Only that manager may decide. An administrator cannot transfer ownership.",
        "در پیشنهاد تغییر نقش دستیار استخدام، شناسهٔ عضو، نقش قبلی و تازه و مدیر مشخص‌شده را بررسی کنید. فقط همان مدیر می‌تواند تصمیم بگیرد. مدیر عادی نمی‌تواند مالکیت را واگذار کند."),
      fori:t("High-impact local agent actions require two distinct, eligible managers. The requester and tracked editors cannot supply either vote. A refusal in Core ends the request.",
        "اقدام حساس دستیار در فوری به دو مدیر مجاز و متفاوت نیاز دارد. درخواست‌کننده و ویرایشگران ثبت‌شده نمی‌توانند رأی بدهند. با رد هسته، درخواست پایان می‌یابد."),
      pazira:t("New template reviews default to two independent legal reviewers. Authors, editors and submitters cannot count as independent votes. Returning a version for changes clears its votes.",
        "بررسی الگوی تازه به‌طور پیش‌فرض با دو ارزیاب حقوقی مستقل است. نویسنده، ویرایشگر و ارسال‌کننده حق رأی مستقل ندارند. بازگشت برای اصلاح رأی‌ها را پاک می‌کند."),
      vitrin:t("The assistant can work with authorized résumé data, facts and imports. Check the current version before applying an edit. Review the audience separately before publishing or sharing.",
        "دستیار با مجوز شما روی رزومه، سوابق و فایل‌های ورودی کار می‌کند. نسخهٔ جاری را پیش از تغییر بررسی کنید. پیش از انتشار یا اشتراک‌گذاری مخاطبان را جدا ببینید."),
      jooya:t("Allowing the assistant to work with applications and settings gives it access to those tasks under your account. Check the draft and sender before taking a delivery decision.",
        "دسترسی به درخواست‌ها و تنظیمات به دستیار اجازه می‌دهد این کارها را در حساب شما انجام دهد. پیش از تصمیم ارسال، پیش‌نویس و فرستنده را بررسی کنید."),
      sohbat:t("Workspace search exposes titles, status and links for authorized rounds. A kit also needs kit read permission. Questions, answers, evaluations and media stay in Sohbat.",
         "در جست‌وجوی فضای کار فقط عنوان، وضعیت و پیوند دور مجاز دیده می‌شود. برای بسته، مجوز خواندن بسته هم لازم است. سؤال، پاسخ، ارزیابی و فایل در صحبت می‌مانند.")
    };
    const optIn=["tik","vaght"].includes(data.id);
    note(rights,t("Before accepting","پیش از پذیرش"),instructions[data.id]||(optIn?
      t("The sign-in request includes optional Core approval access. If you decline it, review a waiting step through the link to Core. Use an account authorized for that request.",
      "درخواست ورود شامل دسترسی اختیاری تأیید در هسته است. اگر آن را نپذیرفتید، مرحلهٔ منتظر را با پیوند هسته و با حساب مجاز همان درخواست بررسی کنید."):
      local(book.checkpoint)),"access");
    const scopes=section("scopes","key",t("Permission directory","فهرست دسترسی‌ها"));
    const output=node("div","permission-list");
    const results=node("p","search-status");
    results.setAttribute("role","status");
    const fields=data.scopes.map(right=>{
      const explanation=right.description?.[lang]||right.name;
      const row=node("div","right",mono(right.name),make("p",explanation));
      if(right.staff_only)row.append(label("key",t("Staff only","فقط کارکنان مجاز"),"small"));
      if(right.agent)row.append(label("ai",t("Eligible for delegation","قابل واگذاری به دستیار"),"small"));
      output.append(row);
      return [row,fold([right.name,explanation,right.description?.en,right.description?.fa].join(" "))];
    });
    const search=inputSearch(t("Search permissions","جست‌وجوی مجوزها"),terms=>{
      let n=0;
      for(const [row,words] of fields){row.hidden=!terms.every(term=>words.includes(term));if(!row.hidden)n++;}
      results.textContent=num(n)+" "+t("permissions","مجوز");
    });
    scopes.append(search,results,output,ref("scopes",t("All registered permissions","همهٔ مجوزهای ثبت‌شده"),"key"));
    const refusal=section("decline","access",t("Decline or correct a request","رد یا اصلاح درخواست"));
    list(refusal,[
      t("Compare the product, organization and intended recipient. For a personal record, confirm which account owns it.",
        "محصول، سازمان و گیرنده را تطبیق دهید. برای پروندهٔ شخصی، حساب صاحب آن را ببینید."),
      t("Decline a request with a changed target or stale version. Reopen the source and prepare a new proposal.",
        "اگر مقصد تغییر کرده یا نسخه قدیمی است، درخواست را رد کنید. منبع را دوباره باز کنید و پیشنهاد تازه بسازید."),
      t("Check the original record after a refusal. If you lost access, ask the workspace administrator to review your role.",
        "پس از رد، پروندهٔ اصلی را بررسی کنید. اگر دیگر دسترسی ندارید، از مدیر فضا بخواهید نقش شما را بازبینی کند.")]);
    finish("access","tools","connections");
  }
  function connect(entry) {
    const {section,finish}=changePage(entry.entry[1],entry,local(book.connect));
    const hand=section("handoff","connections",t("Trace a handoff","دنبال کردن انتقال"));
    hand.append(make("p",local(data.data)),make("p",local(book.checkpoint)));
    const related=node("div","first-route");
    for(const id of book.peers) {
      const product=data.compare.find(([key])=>key===id);
      if(!product)continue;
      if(data.combined||data.suite) {
        const link=a(chapterHref(id,"features"),product[1][lang],"intro");
        link.dataset.manualLink="";
        related.append(link);
      } else related.append(label("connections",product[1][lang]));
    }
    hand.append(related);
    const api=section("contract","api",t("Read the API contract","خواندن قرارداد API"));
    api.append(make("p",t("Choose a public operation and check the path parameters, identity requirements and response in the reference. Use a private development account and a record it owns. Inspect the returned scope and status before writing anything.",
      "یک عملیات عمومی را انتخاب کنید. پارامترهای مسیر، نیازهای هویتی و پاسخ را در مرجع ببینید. از حساب توسعه و پروندهٔ خود آن استفاده کنید. پیش از ثبت تغییر، سطح دسترسی و وضعیت برگشتی را بررسی کنید.")));
    const selector=make("select"), linkHolder=node("div","chosen-route");
    selector.ariaLabel=t("API operation","عملیات API");
    selector.dir="ltr";
    data.api.forEach(([method,path],i)=>selector.append(new Option(method+" "+path,i)));
    selector.onchange=()=>{
      const [method,path,summary]=data.api[Number(selector.value)];
      linkHolder.replaceChildren(mono(method+" "+path));
      if(summary){const hint=make("p",summary);hint.dir="auto";linkHolder.append(hint);}
      linkHolder.append(ref("api",t("Parameters and responses","پارامترها و پاسخ‌ها"),"code",method.toLowerCase()+" "+path));
    };
    selector.onchange();
    api.append(node("label","choice",icon("code"),selector),linkHolder);
    const events=section("events","tools",t("Events and webhooks","رویدادها و وب‌هوک‌ها"));
    const types=[
      ["publishes",t("Published events","رویدادهای ارسالی")],
      ["consumes",t("Received events","رویدادهای دریافتی")],
      ["webhooks",t("Webhook topics","موضوع وب‌هوک")]];
    if(!types.some(([kind])=>data[kind].length)){
      events.append(make("p",t("The current catalogue declares no event topics. Use the listed API operations to read the saved state.","فهرست جاری رویدادی اعلام نکرده است. وضعیت ثبت‌شده را از مسیرهای API بخوانید.")));
    }else{
      events.append(make("p",t("Select a topic to open its entry. Before retrying a delivery, match its identifier with the receiving system. A published event can still be waiting for processing.",
        "برای دیدن مدخل یک موضوع را انتخاب کنید. پیش از تکرار تحویل، شناسه را با سامانهٔ گیرنده تطبیق دهید. ممکن است رویداد ارسال شده باشد و هنوز پردازش نشده باشد.")));
      for(const [kind,title] of types) {
        if(!data[kind].length)continue;
        const group=node("details","event-group",node("summary","",icon("connections"),make("strong",title),make("small",num(data[kind].length)),icon("down",16)));
        for(const value of data[kind]){
          const link=ref("events",value,"code",kind+" "+value);
          link.querySelector("span").dir="ltr";
          group.append(link);
        }
        events.append(group);
      }
    }
    const check=section("verify","check",t("Confirm the outcome","تطبیق نتیجه"));
    check.append(make("p",local(book.example)),nextLink("access"));
    finish("connections","access","docker");
  }
  function docker(entry) {
    const {section,finish}=changePage(entry.entry[1],entry,local(ops.prepare));
    const environment=section("environment","system",t("Prepare a checkout","آماده‌سازی مخزن"));
    const needs=["ahanroba","tavan"].includes(data.id)?" · uv":data.id==="core"?" · OpenSSL":"";
    environment.append(mono("Docker · Compose v2 · Make"+needs));
    environment.append(make("p",t("Run the commands from the root of the "+name+" checkout. Use a disposable development environment and reserve these published host ports.",
     "فرمان‌ها را از ریشهٔ مخزن "+name+" در محیط توسعهٔ جدا اجرا کنید. درگاه‌های میزبان زیر باید آزاد باشند.")));
    environment.append(node("div","tokens",...data.host_ports.map(port=>mono(port))));
    copyBlock(environment,"docker version\ndocker compose version",t("Check prerequisites","بررسی پیش‌نیازها"));
    if(ops.prepareCommand)copyBlock(environment,ops.prepareCommand,t("Prepare development settings","آماده‌سازی تنظیمات توسعه"));
    const configuration=section("config","key",t("Check identity and configuration","بررسی هویت و پیکربندی"));
    if(data.group==="Talent"){
      configuration.append(make("p",t("Start Resana Core on port 8080 first. Set the registered redirect URL and keep the application’s service secret on the server. The public issuer must match the sign-in URL. Use a container-reachable address for backend calls.",
       "ابتدا هستهٔ رسانا را روی درگاه ۸۰۸۰ اجرا کنید. نشانی بازگشت ثبت‌شده را تنظیم کنید و کلید سرویس را فقط در سرور بگذارید. نشانی صادرکنندهٔ عمومی با نشانی ورود یکی باشد. برای تماس داخلی از نشانی در دسترس کانتینر استفاده کنید.")));
      const env=["CORE_CLIENT_SECRET","SESSION_SECRET"];
      if(data.id==="vitrin")env.push("POSTGRES_PASSWORD");
      if(data.id==="tajrobe")env.push("CALENDAR_FEED_SECRET");
      if(data.id==="separ")env.push("SEPAR_DATA_KEY");
      configuration.append(node("div","tokens",...env.map(mono)));
    } else {
      configuration.append(make("p",t("Review compose.yaml and its development environment references. Keep generated settings private. For a connected installation, register the client and check the public issuer, browser callback and service URL together.",
        "فایل compose.yaml و ارجاع‌های محیط توسعه را بررسی کنید. تنظیمات ساخته‌شده را خصوصی نگه دارید. برای نسخهٔ متصل، کارخواه را ثبت کنید و نشانی صادرکننده، بازگشت مرورگر و سرویس را با هم بسنجید.")));
    }
    copyBlock(configuration,ops.config,t("List configured services","فهرست سرویس‌ها"));
    const startup=section("start","play",t("Build and start "+name,"ساخت و اجرای "+name));
    startup.append(make("p",t("Run the repository’s startup command. Leave an attached Compose process running. Use another terminal in the same checkout for status and logs.",
      "فرمان راه‌اندازی مخزن را اجرا کنید. اگر کامپوز در پایانه فعال ماند، برای بررسی وضعیت و گزارش یک پایانهٔ دیگر در همان مخزن باز کنید.")));
    copyBlock(startup,data.run,t("Start","اجرا"));
    copyBlock(startup,ops.inspect,t("Inspect the services","بررسی سرویس‌ها"));
    const url="http://localhost:"+data.port;
    const browser=a(url,url,"open");browser.dir="ltr";
    startup.append(browser);
    const success=section("verify","check",t("Verify a first task","آزمون اولین کار"));
    success.append(make("p",local(book.example)),nextLink("guide/"+data.tour[0].id));
    note(success,t("If sign-in loops","اگر ورود تکرار می‌شود"),t(
      "Compare the issuer and callback with the address in the browser. A host port already assigned to another stack can open the wrong product. Review the port comparison before changing a callback.",
      "نشانی صادرکننده و بازگشت را با مرورگر تطبیق دهید. اگر محیط دیگری همان درگاه را دارد ممکن است محصول نادرست باز شود. پیش از تغییر نشانی بازگشت، درگاه‌ها را مقایسه کنید."));
    const compare=a("#setup",t("Compare development ports","مقایسهٔ درگاه‌ها"),"sort");
    success.append(compare);
    const stop=section("stop","time",t("Stop without deleting data","توقف با حفظ داده‌ها"));
    stop.append(make("p",t("Run in the same Compose project. Keep volumes and generated secrets if you intend to return to this data. Check the checkout’s reset targets before running them. Some remove volumes.",
     "در همان پروژهٔ کامپوز اجرا کنید. اگر به داده‌ها برمی‌گردید، حجم‌ها و کلیدهای ساخته‌شده را نگه دارید. پیش از اجرای دستور بازنشانی مخزن آن را بخوانید. بعضی دستورها حجم‌ها را حذف می‌کنند.")));
    copyBlock(stop,ops.stop,t("Stop services","توقف سرویس‌ها"));
    stop.append(a("https://docs.docker.com/compose/reference/config/",t("Docker Compose configuration","پیکربندی داکر کامپوز"),"open"));
    finish("docker","connections","kubernetes");
  }

  function clusterIntro(section){
    const prep=section("values","edit",t("Prepare environment values","آماده‌سازی مقادیر محیط"));
    prep.append(mono("deploy/helm/"+ops.chart+"/values.yaml"));
    list(prep,[
      t("Start with a reviewed container image version and the existing namespace. Confirm the ingress or gateway hostname, TLS and the callback registered in Core.",
       "نسخهٔ بازبینی‌شدهٔ تصویر و فضای نام موجود را مشخص کنید. نام میزبان، TLS و نشانی بازگشت ثبت‌شده در هسته را بررسی کنید."),
      data.id==="core"?t("Set existingSecret to a Secret in this namespace. Check signing material, database and storage configuration, and the credentials for enabled model calls before rollout.",
        "نام Secret همین فضای نام را در existingSecret بگذارید. کلید امضا، تنظیمات پایگاه داده، ذخیره‌ساز و مجوز مدل‌های فعال را پیش از انتشار بررسی کنید."):
       t("Review the chart’s secrets section. Match each referenced Secret or external store to the target namespace. Check the database, the Core service credential and any enabled delivery channels.",
        "بخش secrets چارت را بخوانید. نام هر Secret یا ذخیره‌ساز بیرونی را با فضای نام مقصد تطبیق دهید. پایگاه داده، کلید سرویس هسته و مسیرهای فعال تحویل را بررسی کنید."),
      t("Read the migration plan and test data restoration separately. Confirm that the cluster supports every resource kind in the rendered output. Review storage classes, application requests and network policy.",
        "برنامهٔ مهاجرت را بخوانید و بازیابی داده را جدا بسنجید. پشتیبانی خوشه از همهٔ نوع‌های منبع خروجی را بررسی کنید. ردهٔ ذخیره‌سازی، درخواست منابع و سیاست شبکه را مرور کنید.")]);
    prep.append(node("div","tokens",...ops.values.map(mono)));
    note(prep,t("Controller settings","تنظیمات کنترل‌گر"),t(
      "Set CONTEXT to the exact kubeconfig context, NAMESPACE to an existing namespace and VALUES to the absolute path of your reviewed values file. Store the file outside the checkout. Keep provider keys in the secret store.",
      "متغیر CONTEXT را برابر با نام دقیق بافت کوبرنتیز، NAMESPACE را برابر با فضای نام موجود و VALUES را مسیر کامل فایل مقادیر بازبینی‌شده بگذارید. فایل را بیرون مخزن و کلیدها را در مخزن اسرار نگه دارید."),"key");
  }
  function rollout(section) {
    const status=section("rollout","check",t("Verify a release","بررسی انتشار"));
    status.append(make("p",t("These read-only commands contact the selected cluster. Run them after an authorized change. Compare the release revision, workload readiness and migration jobs. Inspect a private workflow with a test account.",
        "این فرمان‌های خواندنی به خوشهٔ انتخابی وصل می‌شوند. پس از تغییر مجاز آن‌ها را اجرا کنید. نسخه، آمادگی اجزا و کارهای مهاجرت را بررسی کنید. یک گردش کار خصوصی را با حساب آزمایشی بسنجید.")));
    copyBlock(status,ops.status,t("Cluster checks","بررسی خوشه"));
    status.append(make("p",local(ops.observe)),nextLink("guide/"+data.tour[0].id));
    const back=section("recovery","time",t("If a rollout stalls","اگر انتشار متوقف شد"));
    back.append(make("p",t("Pause further changes. Inspect failed jobs, image pulls, missing secret references and readiness events. Compare against a known working revision. Before a rollback, confirm the previous image can read the migrated schema and that queued messages remain compatible.",
       "تغییرهای بعدی را متوقف کنید. کار ناموفق، دریافت تصویر، ارجاع کلیدها و رویداد آمادگی را ببینید. با نسخهٔ سالم مقایسه کنید. پیش از بازگشت مطمئن شوید تصویر قبلی ساختار تازهٔ داده را می‌خواند و با پیام‌های صف سازگار است.")));
    note(back,t("Stateful changes","تغییرهای ماندگار"),t(
      "Helm’s atomic option cannot undo a payment, a sent message or a committed database migration. Reconcile each affected record and use the appropriate data recovery procedure.",
      "گزینهٔ اتمی هلم پرداخت، پیام ارسال‌شده و مهاجرت ثبت‌شدهٔ پایگاه داده را به عقب برنمی‌گرداند. هر پرونده را تطبیق دهید و روش بازیابی مناسب داده را اجرا کنید."));
  }
  function capacity(section){
    const area=section("capacity","stats",t("Plan application capacity","برآورد منابع برنامه‌ها"));
    const charts=Object.entries(ops.capacity);
    const suite=charts.length>1;
    area.append(make("p",t(
      "Count the pods and add up their CPU and memory requests. The minimum and maximum use the chart’s autoscaler bounds. Fixed workloads keep their configured replica count.",
      "تعداد پادها و مجموع پردازنده و حافظهٔ درخواستی آن‌ها را ببینید. حداقل و حداکثر از تنظیمات مقیاس خودکار خوانده می‌شود. برای اجزای ثابت تعداد نمونه‌های تعریف‌شده در چارت ملاک است."
    )));
    const plan=node("div","request-plan");
    const controls=node("div","request-presets");
    const modes=[
      ["single",t("One per workload","یکی از هر جزء")],
      ["minimum",t("Chart minimum","حداقل چارت")],
      ["maximum",t("Chart maximum","حداکثر چارت")]
    ];
    const choice=(title,id,options)=>{
      const picker=make("select");
      picker.id=id;
      for(const [value,name] of options){
        const item=make("option",name);
        item.value=value;
        picker.append(item);
      }
      const caption=label(id==="plan-mode"?"stats":"system",title,"label","request-label");
      caption.htmlFor=picker.id;
      controls.append(node("div","",caption,picker));
      return picker;
    };
    const mode=choice(t("Replica counts","تعداد نمونه‌ها"),"plan-mode",modes);
    mode.value="minimum";
    const selected=new Set([data.id]);
    let family, summary;
    const checks=[];
    const filters=node("details","request-filters");
    if(suite){
      family=choice(t("Products","محصولات"),"plan-products",[
        ["core",t("Core only","فقط هسته")],["Hire",t("Core + Hire","هسته و استخدام")],
        ["Talent",t("Core + Talent","هسته و کارجو")],["Shared",t("Core + Shared","هسته و محصولات مشترک")],
        ["all",t("All products","تمام محصولات")],["custom",t("Choose products","انتخاب محصول‌ها")]
      ]);
      summary=label("sort",t("Choose products","انتخاب محصول‌ها"),"summary");
      filters.append(summary);
      const list=node("div","request-options");
      for(const [id,row] of charts){
        const input=make("input");
        input.type="checkbox";
        input.value=id;
        input.checked=selected.has(id);
        input.onchange=()=>{
          if(input.checked) selected.add(id); else selected.delete(id);
          family.value="custom";
          repaint();
        };
        checks.push(input);
        list.append(node("label","",input,make("span",row.name[lang])));
      }
      filters.append(list);
      family.onchange=()=>{
        const preset=family.value;
        if(preset==="custom"){
          filters.open=true;
          checks[0].focus();
          return;
        }
        selected.clear();
        for(const [id,row] of charts){
          if(id==="core"||preset==="all"||row.group===preset)selected.add(id);
        }
        for(const box of checks)box.checked=selected.has(box.value);
        repaint();
      };
    }
    const stats=node("dl","request-numbers");
    stats.setAttribute("aria-live","polite");
    stats.setAttribute("aria-atomic","true");
    const summaryText=make("p");
    const download=label("download",t("Download estimate","دریافت برآورد"),"a","manual-link");
    const chartRows=node("div","request-charts");
    const breakdown=node("details","request-filters",
      label("stats",t("Requests by product","درخواست هر محصول"),"summary"),chartRows);
    const columns=[
      ["pods",t("Pods","پادها"),1],
      ["milliCPU",t("CPU cores","هستهٔ پردازنده"),1000],
      ["memoryMiB",t("RAM · GiB","حافظه · گیبی‌بایت"),1024]
    ];
    const fmt=quantity=>quantity.toLocaleString(lang,{maximumFractionDigits:3});
    function repaint(){
      const chosen=charts.filter(([id])=>selected.has(id));
      const items=chosen.map(([,row])=>({chart:row.chart,...row[mode.value]}));
      if(summary) summary.lastChild.textContent=t("Select products","انتخاب محصولات")+" · "+num(chosen.length);
      const totals={};
      stats.replaceChildren();
      chartRows.replaceChildren();
      for(const [key,unit,divisor] of columns){
        const amount=items.reduce((n,item)=>n+item[key],0);
        totals[key]=amount;
        const value=make("dd",fmt(amount/divisor));
        value.dataset.metric=key;
        value.dataset.total=String(amount);
        const level=make("progress");
        level.setAttribute("aria-hidden","true");
        level.max=Math.max(1,amount,chosen.reduce((n,[,row])=>n+row.maximum[key],0));
        level.value=amount;
        stats.append(node("div","",make("dt",unit),value,level));
      }
      if(suite){
        for(const [,row] of chosen){
          const item=row[mode.value];
          const values=columns.map(([key,unit,divisor])=>
            node("small","",make("bdi",fmt(item[key]/divisor))," ",make("span",unit)));
          chartRows.append(node("div","",make("strong",row.name[lang]),...values));
        }
      }
      const empty=!chosen.length;
      breakdown.hidden=!suite||empty;
      summaryText.textContent=empty?t("Select a product to start the estimate.","برای برآورد، یک محصول را انتخاب کنید."):
        mode.value==="single"?t("This example uses a single replica of each enabled workload. It has no redundant application pods.",
          "در این نمونه هر جزء فعال فقط یک پاد دارد و پاد جایگزینی برای آن در نظر گرفته نشده است."):
        mode.value==="minimum"?t("This is the starting request if every autoscaler is at its lower bound.",
          "این برآورد برای حالتی است که همهٔ مقیاس‌گرها در حداقل خود هستند."):
        t("Every enabled autoscaler is at its upper bound. Allow extra room for rolling updates.",
          "همهٔ مقیاس‌گرهای فعال در بالاترین حد خود هستند. برای به‌روزرسانی تدریجی منابع بیشتری کنار بگذارید.");
      download.hidden=empty;
      if(empty){
        download.removeAttribute("href");
        return;
      }
      const report={version:1,scope:"application-requests",mode:mode.value,totals,products:items};
      download.href="data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(report,null,2)+"\n");
      download.download=ops.chart+"-"+mode.value+"-requests.json";
    }
    plan.append(controls);
    if(suite)plan.append(filters);
    plan.append(stats,summaryText,breakdown,download);
    area.append(plan,make("p",t(
      "Only enabled application workloads count here. Budget separately for databases, networking, storage, observability, batch jobs and the cluster itself. Compare with your rendered values before choosing a node.",
      "فقط اجزای فعال برنامه در این برآورد آمده‌اند. منابع پایگاه داده، شبکه، ذخیره‌سازی، پایش، کارهای زمان‌بندی‌شده و خود خوشه را جدا حساب کنید. پیش از انتخاب سرور اعداد را با خروجی هلم محیط خود تطبیق دهید."
    )));
    mode.onchange=repaint;
    repaint();
  }

  function kubernetes(entry){
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Trace the "+num(ops.components.length)+" components in the "+name+" chart. Render manifests offline, choose an installation path and check a real workflow after release.",
      "چارت هلم "+name+" شامل "+num(ops.components.length)+" جزء است. مانیفست‌ها را بدون اتصال به خوشه بسازید، روش نصب را انتخاب کنید و پس از انتشار یک گردش کار واقعی را بیازمایید."));
    const map=section("resources","system",t("Workloads and resources","اجزا و منابع"));
    map.append(make("p",local(ops.observe)));
    map.append(make("p",t("Choose a component to see its exact values path. The figures are defaults for a single replica in the checked-in chart. Overrides, autoscaling and auxiliary services can change the total.",
      "هر جزء را انتخاب کنید تا مسیر تنظیمات آن در فایل مقادیر چارت را ببینید. اعداد جدول، منابع درخواستی یک نمونه با تنظیمات پیش‌فرض مخزن هستند. تعداد نمونه‌ها، مقیاس‌گذاری خودکار و سرویس‌های جانبی روی مجموع منابع اثر می‌گذارند.")));
    const units=node("div","unit-pick"), display=node("div","unit-values");
    display.setAttribute("aria-live","polite");
    function choose(unit) {
      const v=ops.resources[unit];
      for(const pod of layout.querySelectorAll("[data-workload]")){
        pod.classList.toggle("selected", ops.components[Number(pod.dataset.workload)]===unit);
      }
      for(const btn of units.children)btn.setAttribute("aria-pressed",String(btn.dataset.unit===unit));
      const definition=node("dl","unit-scale");
      for(const [term,value] of [
        [t("Replicas","تعداد نمونه"),v.replicas==null?"—":num(v.replicas)],
        [t("CPU request","درخواست پردازنده"),v.cpu||"—"],
        [t("Memory request","درخواست حافظه"),v.memory||"—"]]){
        definition.append(node("div","",make("dt",term),node("dd","",mono(value))));
      }
      const hints=node("div","unit-state",mono(v.key));
      if(v.scaling){
        const scale=label("stats",t("Autoscaling","مقیاس‌دهی خودکار"),"small");
        scale.append(mono(v.controller+" "+num(v.minimum)+"–"+num(v.maximum)));
        hints.append(scale);
      }
      if(v.containers){
        const detail=label("docker",t("Combined requests for","مجموع درخواست‌های"),"small");
        detail.append(mono(v.containers.join(", ")));
        hints.append(detail);
      }
      if(!v.enabled)hints.append(label("alert",t("Off by default","پیش‌فرض غیرفعال"),"small"));
      display.replaceChildren(hints,definition);
    }
    for(const name of ops.components){
      const button=node("button","",icon(name==="api"?"api":name.includes("agent")?"ai":"docker",15),mono(name));
      button.dataset.unit=name;
      button.onclick=()=>choose(name);
      units.append(button);
    }
    map.append(units,display);
    choose("api");
    capacity(section);
    const preview=section("render","code",t("Render without a cluster","ساخت خروجی بدون اتصال به خوشه"));
    preview.append(make("p",t("Use Helm 3 from the repository root. Review the generated resource kinds and inspect the private temporary file. A successful render proves that the templates expand with these values.",
       "از ریشهٔ مخزن هلم ۳ را اجرا کنید. نوع منابع و فایل موقت خصوصی را بررسی کنید. ساخت موفق نشان می‌دهد الگوها با همین مقادیر به خروجی تبدیل می‌شوند.")));
    if(ops.local)preview.append(make("p",t("This chart uses a library next to it. Keep the deploy/helm directory intact when building dependencies.",
      "چارت کتابخانه در پوشهٔ مجاور قرار دارد. برای ساخت وابستگی‌ها ساختار پوشهٔ deploy/helm را حفظ کنید.")));
    if(data.id==="core")note(preview,t("Preview values","مقادیر پیش‌نمایش"),t("The CI file supplies a test secret name to render Core. Prepare your own reviewed settings before installing.","فایل آزمون برای ساخت خروجی هسته نام آزمایشی کلید را می‌دهد. پیش از نصب مقادیر واقعی بازبینی‌شده را آماده کنید."));
    copyBlock(preview,ops.render,t("Offline preview","پیش‌نمایش آفلاین"));
    preview.append(a("https://helm.sh/docs/v3/helm/helm_template/",t("Helm template reference","راهنمای ساخت خروجی هلم"),"open"));
    clusterIntro(section);
    const apply=section("apply","kubernetes",t("Install or upgrade with Helm","نصب یا ارتقا با هلم"));
    note(apply,t("Changes a cluster","خوشه را تغییر می‌دهد"),t(
      "Choose this command or the Ansible path for the same release. Run only against an approved destination. The namespace must already exist. The command waits up to 15 minutes.",
      "برای همین انتشار یک روش، هلم یا انسیبل، انتخاب کنید. تنها در مقصد تأییدشده اجرا کنید. فضای نام باید از قبل وجود داشته باشد. فرمان تا ۱۵ دقیقه منتظر می‌ماند."));
    copyBlock(apply,ops.upgrade,t("Apply to cluster","اعمال روی خوشه"));
    apply.append(nextLink("ansible",t("Use Ansible for this release","انتشار همین نسخه با انسیبل")));
    rollout(section);
    apply.append(nextLink("infrastructure"),nextLink("flux"));
    finish("kubernetes","docker","ansible");
  }
  function ansible(entry) {
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Use a controller to prepare and review the "+name+" chart. Start in check mode. Applying a release requires an explicit context, namespace and values file.",
      "چارت "+name+" را از کنترل‌گر آماده و بررسی کنید. با حالت بررسی شروع کنید. برای انتشار، بافت، فضای نام و فایل مقادیر را صریح تعیین کنید."));
    const install=section("controller","ansible",t("Set up the controller","آماده‌سازی کنترل‌گر"));
    install.append(make("p",t("Use a controller with Python 3.13, Helm 3 and the checked-out repository. The pinned Ansible distribution includes kubernetes.core. If your environment uses ansible-core alone, install the collection from the repository’s requirements instead.",
      "کنترل‌گری با پایتون ۳٫۱۳، هلم ۳ و مخزن محصول لازم است. نسخهٔ مشخص‌شدهٔ انسیبل مجموعهٔ kubernetes.core را دارد. اگر فقط ansible-core دارید، مجموعه را از فهرست نیازهای همین مخزن نصب کنید.")));
    copyBlock(install,ops.install,t("Controller environment","محیط کنترل‌گر"));
    copyBlock(install,"ansible-galaxy collection install -r deploy/ansible/requirements.yml",t("For ansible-core only","فقط برای ansible-core"));
    const dry=section("check","check",t("Rehearse the release","تمرین انتشار"));
    dry.append(make("p",t("The playbook locates the application chart, stages a private copy and runs Helm lint and template. Check mode skips the cluster write even when a caller supplied the apply flag.",
      "پلی‌بوک چارت برنامه را پیدا می‌کند، نسخه‌ای خصوصی می‌سازد و بررسی و ساخت خروجی هلم را اجرا می‌کند. در حالت بررسی حتی با گزینهٔ اعمال هم تغییری به خوشه فرستاده نمی‌شود.")));
    copyBlock(dry,ops.check,t("Check the bundled defaults","بررسی پیش‌فرض‌ها"));
    dry.append(make("p",t("Look for failed=0 and changed=0. The controller removes its staged copy when the render ends. Check mode cannot confirm cluster credentials or readiness.",
      "در نتیجه، failed=0 و changed=0 را ببینید. کنترل‌گر پس از پایان، نسخهٔ موقت را حذف می‌کند. این بررسی اعتبار دسترسی یا آمادگی خوشه را تأیید نمی‌کند.")));
    clusterIntro(section);
    const publish=section("publish","play",t("Use reviewed settings","استفاده از مقادیر بازبینی‌شده"));
    copyBlock(publish,ops.validate,t("Preview environment values","پیش‌نمایش مقادیر محیط"));
    note(publish,t("Changes a cluster","خوشه را تغییر می‌دهد"),t(
      "After approval, use the same controller, context and reviewed values. The playbook uses the chart name as the release name, resets values to the reviewed configuration, and waits for readiness.",
      "پس از تأیید، از همان کنترل‌گر، بافت و مقادیر استفاده کنید. نام انتشار همان نام چارت است. پلی‌بوک مقادیر را با پیکربندی بررسی‌شده جایگزین می‌کند و منتظر آمادگی می‌ماند."));
    copyBlock(publish,ops.apply,t("Apply with Ansible","اعمال با انسیبل"));
    publish.append(a("https://docs.ansible.com/ansible/latest/collections/kubernetes/core/helm_module.html",t("Ansible Helm module","ماژول هلم در انسیبل"),"open"));
    rollout(section);
    finish("ansible","kubernetes","infrastructure");
  }

  function inventoryReview(preview, picker) {
    const base=ops.cloud.baseline;
    const panel=node("div","inventory-review");
    const title=label("stats",t("Compare your preview","مقایسهٔ پیش‌نمایش"),"h3");
    const intro=make("p",t(
      "For "+base.chart+" on Kubernetes "+base.kube_version+", the sample values render "+num(base.total)+" objects without test hooks. Different values can change these counts.",
      "در کوبرنتیز "+numVersion(base.kube_version)+" با مقادیر نمونه، چارت "+base.chart+" بدون هوک‌های آزمون "+num(base.total)+" منبع می‌سازد. با تغییر مقادیر ممکن است تعداد منابع تغییر کند."
    ));
    function numVersion(v){return v.split(".").map(n=>num(Number(n))).join(".");}
    const list=make("details");
    const summary=label("system",t("Objects by kind","منابع به تفکیک نوع"),"summary");
    summary.append(icon("down",16));
    const rows=node("div","inventory-rows");
    list.append(summary,rows);
    const help=make("p",t(
      "Paste only the single JSON line printed by the preview command above. Keep manifests, saved plans and credentials out of this field. The comparison runs in this tab.",
      "فقط همان یک خط JSON از خروجی دستور پیش‌نمایش بالا را وارد کنید. مانیفست، فایل برنامه یا اطلاعات ورود را اینجا نگذارید. مقایسه در همین زبانه انجام می‌شود."
    ));
    help.id="inventory-help";
    const field=make("textarea");
    field.id="inventory-input";
    field.dir="ltr";
    field.spellcheck=false;
    field.rows=3;
    field.maxLength=8192;
    field.autocomplete="off";
    field.setAttribute("aria-describedby",help.id);
    const caption=label("code",t("Preview JSON","خروجی JSON پیش‌نمایش"),"label");
    caption.htmlFor=field.id;
    const run=label("stats",t("Compare counts","مقایسهٔ تعداد"),"button");
    const clear=label("erase",t("Clear","پاک کردن"),"button");
    const feedback=node("p","inventory-result");
    feedback.setAttribute("role","status");
    const actions=node("div","inventory-actions",run,clear);
    function render(actual){
      const changed=[];
      const names=[...new Set([...Object.keys(base.kinds),...Object.keys(actual??{})])].sort();
      if(actual){
        const differs=k=>Number((base.kinds[k]??0)!==(actual[k]??0));
        names.sort((a,b)=>differs(b)-differs(a));
      }
      const table=make("table");
      const head=make("tr");
      for(const text of [t("Kind","نوع"),t("Guide","راهنما"),...(actual?[t("Your preview","پیش‌نمایش شما")]:[])]){
        const cell=make("th",text);cell.scope="col";head.append(cell);
      }
      const body=make("tbody");
      for(const k of names){
        const expected=base.kinds[k]??0;
        const row=make("tr"),cell=node("th","",mono(k));
        cell.scope="row";
        row.append(cell,make("td",num(expected)));
        if(actual){
          const found=actual[k]??0;
          const val=make("td",num(found));
          if(found!==expected){
            changed.push(k);
            const delta=make("bdi",(found>expected?"+":"−")+num(Math.abs(found-expected)));
            delta.dir="ltr";
            val.append(" ",delta);
            row.classList.add("inventory-difference");
          }
          row.append(val);
        }
        body.append(row);
      }
      table.append(node("thead","",head),body);
      rows.replaceChildren(table);
      return changed;
    }
    function reset(){
      field.value="";
      field.removeAttribute("aria-invalid");
      feedback.replaceChildren();
      list.open=false;
      render(null);
    }
    function fail(text){
      field.setAttribute("aria-invalid","true");
      feedback.replaceChildren(icon("alert"),make("span",text));
      field.focus();
    }
    field.oninput=()=>{
      if(feedback.hasChildNodes()){
        field.removeAttribute("aria-invalid");
        feedback.replaceChildren();
        render(null);
      }
    };
    run.onclick=()=>{
      const text=field.value.trim();
      const error=t("Use the complete preview line, including its counts. Other JSON formats are unsupported.",
        "خط کامل پیش‌نمایش را با تعداد منابع وارد کنید. قالب‌های دیگر JSON پشتیبانی نمی‌شوند.");
      let item;
      if(!text||text.length>8192||text.includes("\n"))return fail(error);
      try {item=JSON.parse(text);} catch {return fail(error);}
      const keys=["chart","engine","kinds","kube_version","mode","namespace","total"];
      if(!item||typeof item!=="object"||Object.keys(item).length!==keys.length||!keys.every(k=>Object.hasOwn(item,k))||item.mode!=="preview"||
        typeof item.kinds!=="object"||!item.kinds||Array.isArray(item.kinds)||
        !["tofu","terraform"].includes(item.engine)||typeof item.chart!=="string"||
        typeof item.namespace!=="string"||!/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/.test(item.namespace)||
        typeof item.kube_version!=="string"||!/^1\.\d{1,2}\.\d{1,3}$/.test(item.kube_version)||
        Object.keys(item.kinds).length>128||!Number.isSafeInteger(item.total)||item.total<1||
        !Object.entries(item.kinds).every(([k,n])=>/^[A-Z][a-zA-Z0-9.-]{0,100}$/.test(k)&&Number.isSafeInteger(n)&&n>0&&n<=1e6)||
        Object.values(item.kinds).reduce((n,m)=>n+m,0)!==item.total)return fail(error);
      if(item.chart!==base.chart)return fail(t("Choose the guide for that chart or paste a "+base.chart+" preview.",
        "راهنمای چارت مربوط را باز کنید یا پیش‌نمایش "+base.chart+" را وارد کنید."));
      if(item.engine!==picker.querySelector("[aria-pressed=true]").dataset.engine)return fail(t(
        "Select the engine that produced this preview and compare again.",
        "ابزاری را انتخاب کنید که این پیش‌نمایش را ساخته است و دوباره مقایسه کنید."));
      if(item.kube_version!==base.kube_version)return fail(t(
        "Use Kubernetes "+base.kube_version+" to compare against this sample.",
        "برای مقایسه با این نمونه از نسخهٔ "+numVersion(base.kube_version)+" کوبرنتیز استفاده کنید."));
      const changed=render(item.kinds);
      const result=changed.length?t(
        (changed.length===1?"The count differs for "+changed[0]+". ":"Counts differ for "+num(changed.length)+" resource kinds. ")+
        "Review the chart settings and dependencies.",
        "تعداد منابع برای "+num(changed.length)+" نوع متفاوت است. تنظیمات چارت و وابستگی‌ها را بررسی کنید."):t(
        "All "+num(base.total)+" objects match by kind. Review the actual values before a release.",
        "تعداد هر نوع از "+num(base.total)+" منبع یکسان است. پیش از انتشار، مقادیر واقعی را بررسی کنید.");
      field.removeAttribute("aria-invalid");
      field.value="";
      feedback.replaceChildren(icon(changed.length?"alert":"check"),make("span",result));
      list.open=changed.length>0;
    };
    clear.onclick=()=>{reset();field.focus();};
    panel.append(title,intro,caption,help,field,actions,feedback,list);
    preview.append(panel);
    reset();
    return ()=>{
      if(feedback.hasChildNodes()&&!field.value)reset();
      else {field.removeAttribute("aria-invalid");feedback.replaceChildren();}
    };
  }

  function infrastructure(entry){
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Preview the "+name+" chart with either tool and compare the resources with Helm. Choose one tool to manage the release on Kubernetes.",
      "با یکی از دو ابزار، پیش‌نمایش چارت "+name+" را بسازید و منابع آن را با خروجی هلم مقایسه کنید. مدیریت هر انتشار روی کوبرنتیز را به یک ابزار بسپارید."
    ));
    const preview=section("preview","infra",t("Render without cluster access","آزمون بدون اتصال به خوشه"));
    preview.append(make("p",t(
      "Use Python 3.10 or later, Helm 3 and your choice of OpenTofu or Terraform 1.10 or later in the 1.x series. Run commands from the repository root. The first initialization downloads the locked Helm provider from the engine’s registry. A configured provider mirror can serve it instead.",
      "پایتون ۳٫۱۰ به بالا، هلم ۳ و یکی از دو ابزار با نسخهٔ ۱٫۱۰ یا جدیدتر از شاخهٔ ۱ لازم است. دستورها را از ریشهٔ مخزن اجرا کنید. راه‌اندازی نخست، نسخهٔ ثبت‌شدهٔ افزونهٔ هلم را از مخزن ابزار یا آینهٔ تنظیم‌شده دریافت می‌کند."
    )));
    const picker=node("div","unit-pick engine-pick");
    picker.setAttribute("role","group");
    picker.ariaLabel=t("Select an infrastructure tool","انتخاب ابزار زیرساخت");
    const selection=make("div");
    selection.setAttribute("aria-live","polite");
    preview.append(picker,selection);
    preview.append(make("p",t(
      "The preview runs Helm lint, renders the chart and compares resource counts by kind with a read-only plan. It includes "+num(ops.components.filter(c=>ops.resources[c].enabled).length)+" enabled application workloads with the supplied defaults. Test hooks are excluded. Replace 1.35.0 with your target Kubernetes version. The check exercises templates and cannot establish cluster health.",
      "در پیش‌نمایش، هلم ابتدا چارت را بررسی و مانیفست‌ها را تولید می‌کند. سپس تعداد منابع هر نوع با خروجی دستور plan مقایسه می‌شود. با مقادیر پیش‌فرض، "+num(ops.components.filter(c=>ops.resources[c].enabled).length)+" جزء برنامه فعال است و آزمون‌های هلم شمرده نمی‌شوند. به جای 1.35.0 نسخهٔ کوبرنتیز مقصد را وارد کنید. این تطبیق سلامت خوشه را نشان نمی‌دهد."
    )));
    if(data.id==="core")note(preview,t("Core preview","پیش‌نمایش هسته"),t("The bundled CI values supply a test Secret name. For release preparation, select a complete file outside this checkout with the real Secret references.","فایل آزمون هسته نام آزمایشی یک سکرت را در اختیار پیش‌نمایش می‌گذارد. برای انتشار، تنظیمات کامل و ارجاع واقعی به سکرت‌ها را بیرون مخزن آماده کنید."));
    const clearResult=inventoryReview(preview,picker);
    const plan=section("plan","system",t("Prepare an isolated release","آماده‌سازی انتشار در پوشهٔ جدا"));
    plan.append(make("p",t(
      "Use an existing namespace and an operator with access to the release. Store state in a separate namespace with restricted Secrets and Lease permissions. Keep the same backend, engine and default workspace for every revision. Enabling two release managers on the same name risks undoing the other’s changes.",
      "فضای نام مقصد باید موجود باشد و مسئول انتشار به آن دسترسی داشته باشد. وضعیت را در فضای نام جدا با دسترسی محدود به سکرت و Lease نگه دارید. در نسخه‌های بعد همان ابزار، محل ذخیره و فضای کاری پیش‌فرض را به کار ببرید. مدیریت هم‌زمان با دو ابزار می‌تواند تغییرات قبلی را برگرداند."
    )));
    const settings=node("dl","cloud-target");
    for(const [key,meaning] of [
      ["CONTEXT",t("Exact context from the reviewed kubeconfig.","نام دقیق زمینه در فایل اتصال به خوشه.")],
      ["KUBE_CONFIG",t("Trusted kubeconfig file outside the repository.","فایل معتبر اتصال، بیرون مخزن.")],
      ["NAMESPACE",t("Existing namespace for the "+ops.chart+" release.","فضای نام موجود برای نصب "+name+".")],
      ["STATE_NAMESPACE",t("Restricted namespace for remote state and the lock.","فضای نام محدود برای وضعیت و قفل نوشتن.")],
      ["VALUES",t("Complete values file outside the checkout, including image pins and Secret references.","فایل کامل مقادیر بیرون مخزن، شامل نسخهٔ دقیق تصویرها و ارجاع به سکرت‌ها.")],
      ["STAGE",t("An unused private directory path outside the checkout. Its parent must exist.","مسیر پوشه‌ای تازه بیرون مخزن. پوشهٔ والد باید موجود باشد.")]
    ])settings.append(node("div","",node("dt","",mono(key)),make("dd",meaning)));
    const prepare=make("div");
    plan.append(settings,prepare,make("p",t(
      "Preparation copies the chart and values into the private directory, verifies the provider lock and runs configuration validation with the backend disabled. Review target.json, state.hcl and values.yaml there. Keep that directory private through apply. It can contain confidential material.",
      "در مرحلهٔ آماده‌سازی، چارت و مقادیر در پوشه‌ای خصوصی کپی می‌شوند. نسخهٔ افزونه و پیکربندی بدون اتصال به محل ذخیرهٔ وضعیت بررسی می‌شوند. فایل‌های target.json و state.hcl و values.yaml را همان‌جا بازبینی کنید. این پوشه می‌تواند اطلاعات محرمانه داشته باشد."
    )));
    const release=section("release","check",t("Review the live plan and apply","بررسی برنامهٔ واقعی و اجرا"));
    note(release,t("Cluster access starts here","از این مرحله به خوشه متصل می‌شوید"),t(
      "Initialization can read or create remote state. Review the existing release owner and state backup first. If the release already exists, stop and plan an explicit migration before proceeding. Never copy state or plan output into a public ticket.",
      "راه‌اندازی ممکن است وضعیت را در خوشه بخواند یا بسازد. ابتدا مسئول نصب قبلی و نسخهٔ پشتیبان وضعیت را بررسی کنید. اگر این نصب وجود دارد، برای انتقال آن برنامه‌ریزی کنید. وضعیت و خروجی برنامه را در تیکت عمومی قرار ندهید."
    ));
    const diff=make("div"),apply=make("div");
    release.append(diff,make("p",t(
      "Check the namespace, image revisions, migrations, storage changes and resource counts. The following command immediately executes the saved plan. Run it only after approval. The release waits up to 15 minutes for operations including jobs. A failed migration may still require database recovery.",
      "فضای نام، نسخهٔ تصویرها، تغییرات پایگاه داده و ذخیره‌سازی و تعداد منابع را بررسی کنید. دستور بعدی برنامهٔ ذخیره‌شده را بلافاصله اجرا می‌کند. فقط پس از تأیید اجرا کنید. برای عملیات از جمله کارهای پس‌زمینه تا ۱۵ دقیقه انتظار در نظر گرفته شده است. تغییر ناموفق داده‌ها ممکن است به بازیابی پایگاه داده نیاز داشته باشد."
    )),apply);
    const engines=[["tofu","OpenTofu"],["terraform","Terraform"]];
    const select=key=>{
      clearResult();
      const url=new URL(location.href);
      if(key==="terraform")url.searchParams.set("engine",key);
      else url.searchParams.delete("engine");
      try {history.replaceState(null,"",url);} catch { /* File preview in an offline reader. */ }
      const commands=ops.cloud.engines[key];
      for(const button of picker.children)button.setAttribute("aria-pressed",String(button.dataset.engine===key));
      const engine=engines.find(item=>item[0]===key)[1];
      for(const [el,cmd,action] of [
        [selection,"preview",t("Local plan","آزمون محلی")],
        [prepare,"prepare",t("Prepare","آماده‌سازی")],
        [diff,"plan",t("Connected plan","برنامهٔ متصل به خوشه")],
        [apply,"apply",t("Approved release","انتشار تأییدشده")]
      ]){
        el.replaceChildren();
        copyBlock(el,commands[cmd],engine+" · "+action);
      }
    };
    for(const [key,title] of engines){
      const button=label(key,title,"button");
      button.dataset.engine=key;
      button.onclick=()=>select(key);
      picker.append(button);
    }
    select(new URL(location.href).searchParams.get("engine")==="terraform"?"terraform":"tofu");
    rollout(section);
    finish("infrastructure","ansible","vagrant");
  }

  function vagrant(entry){
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Give a teammate a clean room for the "+ops.chart+" chart. The guest checks the committed files with both engines, without sharing a home directory or cluster credentials.",
      "برای آزمون چارت "+name+" یک ماشین مجازی تازه بسازید. مهمان با هر دو ابزار فایل‌های ثبت‌شده را بررسی می‌کند و به پوشهٔ شخصی و مشخصات اتصال خوشه نیازی ندارد."
    ));
    const host=section("host","vagrant",t("Package the checked-in chart","بسته‌بندی چارت ثبت‌شده"));
    host.append(make("p",t(
      "Use a Git checkout, Vagrant 2.4, a POSIX shell and a compatible VM provider. The default VirtualBox guest uses two CPUs and 2 GiB of RAM. Allow space for the OS image, provider cache and working directories. Network access is needed for the first downloads.",
      "یک نسخه از مخزن گیت، وگرنت ۲٫۴، پوستهٔ سازگار با POSIX و ابزار اجرای ماشین مجازی لازم است. مهمان پیش‌فرض VirtualBox دو پردازنده و ۲ گیبی‌بایت حافظه می‌خواهد. برای تصویر سیستم، حافظهٔ نهان افزونه‌ها و فایل‌های موقت فضای کافی و برای دریافت نخست به شبکه دسترسی داشته باشید."
    )));
    copyBlock(host,ops.cloud.lab,t("Prepare and validate","آماده‌سازی و بررسی"));
    note(host,t("Which revision is inside?","کدام نسخه بسته‌بندی می‌شود؟"),t(
      "The package comes from Git HEAD. Uncommitted edits stay on the host. Check the printed commit and inspect preview.tar.gz before sharing it. Repeat this step after changing the chart.",
      "بسته از آخرین ثبت گیت ساخته می‌شود. تغییرهای ثبت‌نشده روی میزبان می‌مانند. شناسهٔ نسخه و محتوای preview.tar.gz را پیش از انتقال بررسی کنید. پس از هر تغییر چارت بسته را دوباره بسازید."
    ),"check");
    const guest=section("guest","play",t("Boot one guest","اجرای ماشین مهمان"));
    guest.append(make("p",t(
      "Start each command block in the repository root. Choose one provider. Provisioning installs the pinned Linux tools in the guest user’s home, verifies the downloads and renders the chart. The application and databases stay offline.",
      "هر کادر را از ریشهٔ مخزن اجرا و فقط یک میزبان انتخاب کنید. ابزارهای لینوکس با نسخهٔ مشخص در پوشهٔ کاربر مهمان نصب می‌شوند، دریافت‌ها بررسی می‌شوند و چارت ساخته می‌شود. برنامه و پایگاه داده اجرا نمی‌شوند."
    )));
    copyBlock(guest,ops.cloud.boot,"VirtualBox · Ubuntu 24.04");
    guest.append(make("p",t(
      "On a Linux x86-64 host with Bash, QEMU and qemu-img, use the Debian guest. Its SSH port is bound to host loopback. When hardware virtualization is unavailable, set RESANA_LAB_TCG=1 for software emulation. It is slower and uses the same chart checks.",
      "روی لینوکس x86-64 مجهز به QEMU و qemu-img از مهمان دبیان استفاده کنید. اگر مجازی‌سازی سخت‌افزاری در دسترس نیست، برای شبیه‌سازی نرم‌افزاری RESANA_LAB_TCG=1 را تنظیم کنید. این روش کندتر است و همان بررسی‌ها را انجام می‌دهد."
    )));
    copyBlock(guest,ops.cloud.qemu,"QEMU · Debian 12");
    const audit=section("audit","check",t("Read the inventory and stop","بررسی فهرست و توقف"));
    audit.append(make("p",t(
      "Find the two inventory lines. Confirm the chart name, compare resource counts by kind and check "+ops.components.join(", ")+". Inspect the individual component settings in the Kubernetes guide. If one tool fails to initialize, check guest networking and the provider lock for that architecture.",
      "دو سطر فهرست را بیابید. نام چارت و تعداد هر نوع منبع را تطبیق دهید و اجزای برنامه را در راهنمای کوبرنتیز بازبینی کنید. اگر راه‌اندازی یکی از ابزارها ناموفق بود، شبکهٔ مهمان و نسخهٔ ثبت‌شده برای معماری آن را بررسی کنید."
    )));
    copyBlock(audit,ops.cloud.guest,t("Repeat a preview","تکرار پیش‌نمایش"));
    copyBlock(audit,ops.cloud.halt,t("Keep the guest disk","توقف با حفظ دیسک"));
    audit.append(make("p",t(
      "After repackaging, start the same guest with vagrant up --provision from deploy/cloud. Use vagrant destroy there only when the guest disk and all of its outputs can be discarded.",
      "پس از ساخت دوبارهٔ بسته، از مسیر deploy/cloud مهمان را با vagrant up --provision اجرا کنید. فقط زمانی از vagrant destroy استفاده کنید که دیسک مهمان و تمام خروجی‌هایش دیگر لازم نیست."
    )),nextLink("kubernetes"));
    finish("vagrant","infrastructure","flux");
  }

  function flux(entry){
    const {section,finish}=changePage(entry.entry[1],entry,t(
      "Track a reviewed Git revision of "+ops.chart+" with Flux. Generate the release in a suspended state and decide when synchronization should begin.",
      "با فلاکس نسخهٔ بازبینی‌شدهٔ "+name+" در گیت را دنبال کنید. انتشار در حالت تعلیق ساخته می‌شود تا زمان شروع همگام‌سازی را خودتان تعیین کنید."
    ));
    const source=section("source","flux",t("Connect a reviewed source","اتصال منبع بازبینی‌شده"));
    source.append(make("p",t(
      "Use a cluster with Flux source-controller and helm-controller, the v2 HelmRelease API and a dedicated namespace. If another tool already owns the release, plan a migration before enabling Flux. Give the release service account only the chart permissions it needs.",
      "خوشه باید کنترل‌گر منبع و کنترل‌گر هلم فلاکس، رابط نسخهٔ ۲ برای HelmRelease و فضای نام اختصاصی داشته باشد. اگر ابزار دیگری مسئول نصب است، پیش از فعال کردن فلاکس برای انتقال آن برنامه‌ریزی کنید. دسترسی حساب سرویس را به نیازهای چارت محدود کنید."
    )));
    const objects=node("dl","cloud-target");
    for(const [key,desc] of [
      ["GitRepository / "+ops.chart,t("Track this repository at a reviewed revision with deploy/helm included.","این مخزن را در نسخه‌ای بازبینی‌شده همراه پوشهٔ deploy/helm دنبال کنید.")],
      ["ServiceAccount / "+ops.chart+"-release",t("The identity used for the Helm operation.","هویتی که هلم برای نصب استفاده می‌کند.")],
      ["Secret / "+ops.chart+"-values",t("Store the complete values in the values.yaml key. Keep credentials out of Git.","مقادیر کامل را در کلید values.yaml بگذارید. اطلاعات محرمانه را وارد گیت نکنید.")]
    ])objects.append(node("div","",node("dt","",mono(key)),make("dd",desc)));
    source.append(objects);
    const sync=section("sync","tools",t("Generate a suspended release","ساخت انتشار در حالت تعلیق"));
    sync.append(make("p",t(
      "Set NAMESPACE to the namespace containing all three objects. Adjust the names in this command to match your installation. It writes one JSON manifest in the checkout. It sends no requests to your cluster.",
      "متغیر NAMESPACE را برابر فضای نام این سه منبع قرار دهید. نام‌ها را در دستور با محیط خود تطبیق دهید. یک فایل JSON در مخزن محلی ایجاد می‌شود و درخواستی به خوشه ارسال نمی‌شود."
    )));
    copyBlock(sync,ops.cloud.flux,t("Create a review copy","نسخهٔ قابل بازبینی"));
    note(sync,t("First synchronization","اولین همگام‌سازی"),t(
      "Review the chart path and revision, dependency locations, Secret key and release name. Add this HelmRelease to your delivery repository. Review a separate change to spec.suspend before setting it to false. Each later source revision can trigger an upgrade, even at an unchanged chart version.",
      "مسیر و نسخهٔ چارت، محل وابستگی‌ها، کلید سکرت و نام انتشار را بازبینی کنید. فایل را به مخزن انتشار بیفزایید. پیش از تغییر spec.suspend به false آن را جداگانه بررسی کنید. پس از فعال‌سازی، هر ثبت جدید می‌تواند حتی با نسخهٔ ثابت چارت به ارتقا منجر شود."
    ));
    const inspect=section("inspect","check",t("Trace a rollout","پیگیری انتشار"));
    copyBlock(inspect,ops.cloud.inspect,t("Inspect controller status","وضعیت کنترل‌گر"));
    inspect.append(make("p",t(
      "Compare the source revision, release conditions and observed generation. A suspended resource waits for a decision. If reconciliation fails, inspect the source artifact, permissions and values reference, then correct the Git revision and check it again. Review any migration before reverting.",
      "نسخهٔ منبع، وضعیت انتشار و آخرین تغییر دیده‌شده را با هم بسنجید. منبع معلق منتظر تصمیم می‌ماند. اگر تطبیق ناموفق بود، خروجی منبع، مجوزها و ارجاع به مقادیر را بررسی کنید. تنظیمات را در گیت اصلاح و نتیجه را دوباره بررسی کنید. پیش از بازگردانی، تغییرات پایگاه داده را بازبینی کنید."
    )),make("p",local(ops.observe)),a("https://fluxcd.io/flux/components/helm/helmreleases/",t("Flux HelmRelease reference","مرجع انتشار هلم در فلاکس"),"open"));
    finish("flux","vagrant","connections");
  }


  function startingPoints() {
    const roles=[
      {id:"user",sign:"people",title:t("Using "+name,"کار با "+name),text:local(book.example),
       links:["steps","guide/"+data.tour[0].id,"features"]},
      {id:"agent",sign:"ai",title:t("AI assistant","دستیار هوشمند"),text:local(book.prompt),
       links:["ai","tools","access"]},
      {id:"developer",sign:"code",title:t("API developer","توسعه‌دهندهٔ API"),text:local(book.connect),
       links:["connections","library","access"]},
      {id:"operator",sign:"kubernetes",title:t("Deployment","راه‌اندازی"),text:local(ops.observe),
       links:["docker","kubernetes","ansible","infrastructure","vagrant","flux"]}
    ];
    const tabs=$("path-tabs"), panel=$("path-detail");
    const select=(index,focus=false)=>{
      const role=roles[index];
      for (const [i,button] of [...tabs.children].entries()) {
        button.setAttribute("aria-selected",String(index===i));
        button.tabIndex=i===index ? 0 : -1;
      }
      panel.setAttribute("aria-labelledby",tabs.children[index].id);
      const description=node("div","path-description");
      if(role.id==="agent"){
        copyBlock(description,role.text,t("Try this request","این درخواست را امتحان کنید"),"prompt");
      }else {
        description.append(make("p",role.text));
      }
      const links=node("div","path-links",...role.links.map(id=>nextLink(id)));
      panel.replaceChildren(description,links);
      api.save("audience",index?role.id:null);
      if(focus)tabs.children[index].focus();
    };
    roles.forEach((role,index)=>{
      const button=label(role.sign,role.title,"button");
      button.type="button";
      button.id="path-"+role.id;
      button.setAttribute("role","tab");
      button.setAttribute("aria-controls",panel.id);
      button.onclick=()=>select(index);
      button.onkeydown=e=>{
        const dir=fa?-1:1, size=roles.length;
        const dest={Home:0,End:size-1,ArrowRight:(index+dir+size)%size,ArrowLeft:(index-dir+size)%size}[e.key];
        if(!Number.isInteger(dest)||e.isComposing)return;
        e.preventDefault();
        select(dest,true);
      };
      tabs.append(button);
    });
    const choice=new URL(location.href).searchParams.get("audience");
    select(Math.max(0,roles.findIndex(r=>r.id===choice)));
  }
  startingPoints();
  function decorateWalkthrough(index) {
    const chapter=mapped.get(data.tour[index].id);
    for(const [i,h] of [...$("step-body").querySelectorAll("h3")].entries()){
      h.prepend(icon(["key","steps","check"][i],18));
    }
    $("step-note").querySelector("strong").prepend(icon("alert",17));
    const example=$("step-case");
    example.replaceChildren(label("play",t("Worked example","نمونهٔ عملی"),"h3"), make("p",local(chapter.case.example)));
    $("progress").prepend(icon("flag",16));
  }
  api.watchStep(decorateWalkthrough);
  for (const heading of $("commands").querySelectorAll("h3")) {
    const group=heading.parentElement;
    heading.prepend(icon(group.querySelector("a")?"open":group=== $("commands").firstElementChild?"steps":"sort",18));
  }
  for(const id of ["docker","kubernetes","ansible","infrastructure","vagrant","flux"]) $("install-routes").append(nextLink(id));
  const nav=[...$("nav").querySelectorAll("a")];
  for(const link of nav)link.prepend(icon(pages.get(link.hash.slice(1)).entry[2],16));
  for(const [selector,sign] of [
    [".lead a[href='#features']","features"],[".lead a[href='#ai']","ai"],
    ["#language","language"],["#step-link","library"],["#feature-page","page"],
    ["#manual","intro"],["#open-ref","code"],["#reset","close"],["#more","down"],
    [".ports label","sort"],["#system>.eyebrow","system"],["#library>.eyebrow","api"],["#setup .eyebrow","docker"],
    ["#product h2","features"],["#close","close"],["#commands .command button","copy"]
  ]) for(const el of document.querySelectorAll(selector))el.prepend(icon(sign,16));
  for (const [i,button] of [...$("tabs").children].entries()){
    button.prepend(icon(glyph(data.tour[i].id),18));
  }
  for(const [i,b] of [...$("components").querySelectorAll("button")].entries())b.prepend(icon(["access","api","docker","ai"][i]));
  for(const [index,id] of Object.keys(catalog).filter(k=>catalog[k][1].length).entries()){
    $("categories").children[index]?.prepend(icon(({handbook:"intro",workflows:"tools",events:"connections",api:"api",tools:"ai"})[id],16));
  }


  function revealChapter(link){
    if(!link.hasAttribute("aria-current")||find.value||!bar.clientHeight)return;
    const viewport=bar.getBoundingClientRect();
    const active=link.getBoundingClientRect();
    if(active.top<viewport.top||active.bottom>viewport.bottom){
      bar.scrollTop+=active.top-viewport.top-bar.clientHeight/3;
    }
    if(bar.scrollTop<=0)return;
    const end=link.getBoundingClientRect().bottom;
    for(const row of bar.querySelectorAll("summary,details[open] a")){
      const rect=row.getBoundingClientRect();
      if(!rect.height||rect.bottom<=viewport.top)continue;
      if(rect.top<viewport.top&&end+viewport.top-rect.top<=viewport.bottom){
        bar.scrollTop+=Math.floor(rect.top-viewport.top);
      }
      break;
    }
  }
  function highlight(id,reveal=false) {
    activePage=id;
    for(const anchor of nav){
      const part=id.startsWith("guide/")?"features":["tools","access"].includes(id)?"ai":["infrastructure","vagrant","flux"].includes(id)?"infrastructure":
        id==="ansible"?"kubernetes":
        ["library","connections"].includes(id)?"library":["tour","steps","system","setup","product"].includes(id)?"tour":id;
      if(anchor.hash==="#"+part) anchor.setAttribute("aria-current","page");
      else anchor.removeAttribute("aria-current");
    }
    for(const item of rows){
      if(item.id===id){
        item.anchor.setAttribute("aria-current","page");
        if(reveal){
          item.group.open=true;
          revealChapter(item.anchor);
          if(document.fonts?.status==="loading")document.fonts.ready.then(()=>revealChapter(item.anchor));
        }
      } else item.anchor.removeAttribute("aria-current");
    }
  }
  function schedule(){
    if(pending!=null)return;
    pending=requestAnimationFrame(()=>{
      pending=null;
      const line=document.querySelector("header").getBoundingClientRect().bottom+65;
      if(overview.hidden && target) {
        let index=0;
        target.forEach(([el],i)=>{if(el.getBoundingClientRect().top<line)index=i;});
        target.forEach(([,button],i)=>{
          if(i===index)button.setAttribute("aria-current","location");
          else button.removeAttribute("aria-current");
        });
      } else if(!overview.hidden) {
        let id="tour";
        for(const area of ["steps","product","system","setup","library"]){
          if($(area).getBoundingClientRect().top<line)id=area;
        }
        if(id!==activePage)highlight(id==="setup"?"docker":id==="product"?"steps":id);
      }
    });
  }
  const renderers={features:featureIndex,ai:assistant,tools:toolBrowser,access:permissions,
    docker,kubernetes,ansible,infrastructure,vagrant,flux,connections:connect};
  function navigate(initiated=false) {
    const id=location.hash.slice(1)||"tour";
    if(id==="content"){ $("content").focus();return; }
    setDrawer(false);
    resetFind();
    const entry=pages.get(id);
    if(deep(id)){
      overview.hidden=true;
      layout.hidden=false;
      if(id.startsWith("guide/"))feature(entry);
      else renderers[id](entry);
      window.scrollTo({top:0,behavior:"instant"});
      if(initiated)layout.querySelector("h1")?.focus({preventScroll:true});
      highlight(id,true);
    }else{
      window.ResanaArt?.release(layout);
      layout.replaceChildren();
      layout.hidden=true;
      overview.hidden=false;
      document.title=name+t(" · Product guide"," · راهنمای محصول");
      const part=entry?id:(["product","setup"].includes(id)?id:"tour");
      highlight(part==="setup"?"docker":part==="product"?"steps":part,true);
      const section=$(part);
      if(initiated || part!=="tour"){
        section.tabIndex=-1;
        if(initiated)section.focus({preventScroll:true});
        section.scrollIntoView({block:"start",behavior:"instant"});
      }
    }
    schedule();
  }
  addEventListener("hashchange",()=>navigate(true));
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  addEventListener("load",schedule);
  navigate();
}


