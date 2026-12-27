/* Sample records and the rules in docs/spec.md, so every mockup shows the same figures. Mockup only, not app code. */
const TODAY='2026-12-26',DAY=864e5,at=d=>new Date(d+'T00:00:00Z'),days=(a,b)=>Math.round((at(a)-at(b))/DAY);
const STAGES=['New','Qualified','Proposal','Negotiation','Won','Lost'],PROB={New:10,Qualified:25,Proposal:50,Negotiation:75,Won:100,Lost:0};
const O=(id,org,who,name,stage,value,close,todo,due)=>({id,org,who,name,stage,value,close,todo,due});
const deals=[
O(1,'Tidewater Kayaks','Leo Brandt','IT support retainer','New',9600,'2027-02-20','Ask about their current setup','2026-12-29'),
O(2,'Larkspur Florists','Amy Tran','Staff training day','New',2800,'2027-02-12'),
O(3,'Cobalt Cycles','Marcus Lind','Email marketing setup','New',6500,'2027-03-02','Send the sample campaign','2027-01-02'),
O(4,'Redwood Vet Clinic','Sam Iyer','Website refresh','New',14000,'2027-03-18','Book a first call','2027-01-08'),
O(5,'Pine & Copper Plumbing','Greg Walsh','Bookkeeping clean-up','New',4200,'2027-01-30','Ask for last year\'s records','2026-12-30'),
O(6,'Brightside Physio','Priya Nair','Online booking','Qualified',16500,'2027-02-06','Call Priya about the booking demo','2026-12-26'),
O(7,'Juniper Interiors','Sofia Marin','Monthly bookkeeping','Qualified',24000,'2027-01-29'),
O(8,'Fernhill Bakery','Tom Okafor','Search ads','Qualified',7200,'2027-01-22','Share the keyword list','2027-01-05'),
O(9,'Northgate Accounting','Ruth Adeyemi','Network upgrade','Qualified',21000,'2027-02-27','Confirm the site visit','2026-12-31'),
O(10,'Harbor Lane Dental','Dana Reyes','Website rebuild','Proposal',18000,'2027-01-15','Send the revised quote','2026-12-23'),
O(11,'Oakline Builders','Nina Petrov','Brand and signage','Proposal',32000,'2026-12-19','Ask Nina for a sign-off date','2026-12-26'),
O(12,'Millbrook Legal','Helen Cho','Phone system','Proposal',12500,'2026-12-23','Send two customer references','2027-01-02'),
O(13,'Larkspur Florists','Amy Tran','Online shop','Proposal',26000,'2027-02-03','Review the product photos','2027-01-12'),
O(14,'Millbrook Legal','Helen Cho','IT support, 12 months','Negotiation',38000,'2027-01-09','Call Helen about the contract terms','2026-12-25'),
O(15,'Cobalt Cycles','Marcus Lind','Marketing retainer','Negotiation',28500,'2026-12-22','Agree the start date','2026-12-28'),
O(16,'Fernhill Bakery','Tom Okafor','Payroll setup','Negotiation',5400,'2027-01-05'),
O(17,'Harbor Lane Dental','Dana Reyes','IT support, 12 months','Won',21800,'2026-12-18'),O(18,'Tidewater Kayaks','Leo Brandt','Safety training','Won',4900,'2026-12-04'),
O(19,'Oakline Builders','Nina Petrov','Project site','Won',27300,'2026-11-12'),O(20,'Redwood Vet Clinic','Sam Iyer','Bookkeeping setup','Won',8400,'2026-10-21'),
O(21,'Juniper Interiors','Sofia Marin','Website rebuild','Won',15600,'2026-10-06'),O(22,'Northgate Accounting','Ruth Adeyemi','Office move, IT','Won',31000,'2026-09-15'),
O(23,'Brightside Physio','Priya Nair','Local ads','Won',12900,'2026-08-24'),O(24,'Pine & Copper Plumbing','Greg Walsh','Van signage','Won',17500,'2026-08-05'),
O(25,'Fernhill Bakery','Tom Okafor','Menu site','Won',9800,'2026-06-17'),O(26,'Millbrook Legal','Helen Cho','Case file backup','Won',22400,'2026-05-20'),
O(27,'Cobalt Cycles','Marcus Lind','Shop floor training','Won',5600,'2026-05-07'),O(28,'Larkspur Florists','Amy Tran','Brand refresh','Won',11200,'2026-04-14'),
O(29,'Harbor Lane Dental','Dana Reyes','Phone system','Won',19000,'2026-03-26'),O(30,'Juniper Interiors','Sofia Marin','Email setup','Won',6800,'2026-03-03'),
O(31,'Northgate Accounting','Ruth Adeyemi','Staff training','Won',14500,'2026-02-11'),O(32,'Tidewater Kayaks','Leo Brandt','Booking page','Won',8200,'2026-01-22'),
{...O(33,'Oakline Builders','Nina Petrov','Network upgrade','Lost',34000,'2026-11-03'),reached:3},{...O(34,'Redwood Vet Clinic','Sam Iyer','Marketing retainer','Lost',18700,'2026-09-29'),reached:2},
{...O(35,'Brightside Physio','Priya Nair','Payroll setup','Lost',5200,'2026-07-14'),reached:1}];
const contactSteps=[{who:'Amy Tran',org:'Larkspur Florists',todo:'Thank Amy for the referral',due:'2026-12-30'}];
const activity=[['Moved from Proposal to Negotiation','Payroll setup, Fernhill Bakery','Today'],['Call with Nina Petrov','Brand and signage, Oakline Builders','Dec 24'],['Email to Helen Cho','IT support, 12 months, Millbrook Legal','Dec 23'],['Note on Dana Reyes','Website rebuild, Harbor Lane Dental','Dec 21'],['Moved from Negotiation to Won','IT support, 12 months, Harbor Lane Dental','Dec 18'],['Call with Sofia Marin','Monthly bookkeeping, Juniper Interiors','Dec 17'],['Moved from New to Qualified','Network upgrade, Northgate Accounting','Dec 15'],['Added at New','Staff training day, Larkspur Florists','Dec 14']];

const money=v=>'$'+v.toLocaleString('en-US'),short=d=>at(d).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC',...(d.slice(0,4)!==TODAY.slice(0,4)?{year:'numeric'}:{})});
const plural=(n,w)=>n+' '+w+(n===1?'':'s'),sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const isOpen=d=>STAGES.indexOf(d.stage)<4,late=d=>isOpen(d)&&d.close<TODAY?days(TODAY,d.close):0,expected=d=>d.value*PROB[d.stage]/100;
const open=deals.filter(isOpen),byStage=s=>deals.filter(d=>d.stage===s);
const totals={open:sum(open,d=>d.value),expected:Math.round(sum(open,expected))};
const steps=[...open.filter(d=>d.due).map(d=>({todo:d.todo,due:d.due,who:d.who,org:d.org,deal:d})),...contactSteps];
const val=i=>i.deal?i.deal.value:-1,byDue=(a,b)=>a.due.localeCompare(b.due)||val(b)-val(a);
const groups=[['Overdue',steps.filter(i=>i.due<TODAY).sort(byDue)],['Today',steps.filter(i=>i.due===TODAY).sort(byDue)],
['No next step',open.filter(d=>!d.due).sort((a,b)=>b.value-a.value).map(d=>({todo:d.name,who:d.who,org:d.org,deal:d,none:true}))],
['Coming up',steps.filter(i=>i.due>TODAY&&days(i.due,TODAY)<=7).sort(byDue)]];
const later=steps.filter(i=>i.due>TODAY&&days(i.due,TODAY)>7).length;
function reason(i){const l=i.deal&&late(i.deal),tail=l?` <span class="warn">Deal is ${plural(l,'day')} past its close date</span>`:'';
 if(i.none)return `<span class="nostep">${icon('hollow')}No next step</span>`+tail;
 const n=days(i.due,TODAY);if(n<0)return `<span class="label">Overdue by ${plural(-n,'day')}</span>`+tail;
 return `<span>Due ${n===0?'today':n===1?'tomorrow':short(i.due)}${l?'.':''}</span>`+tail}
const reach=d=>d.stage==='Won'?4:d.stage==='Lost'?d.reached:STAGES.indexOf(d.stage);
const funnel=STAGES.slice(0,5).map((s,k)=>({stage:s,value:sum(deals.filter(d=>reach(d)>=k),d=>d.value),count:deals.filter(d=>reach(d)>=k).length}));
const months=[...Array(12)].map((_,k)=>{const m='2026-'+String(k+1).padStart(2,'0'),w=byStage('Won').filter(d=>d.close.startsWith(m));return{name:at(m+'-01').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}),revenue:sum(w,d=>d.value),count:w.length}});
const color=s=>`var(--${s.toLowerCase()})`;

const P={dash:'<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z"/>',org:'<path d="M4 20V5h9v15M13 10h7v10M3 20h18M7.5 9h2M7.5 13h2M16.5 14h.5"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.8-4 3.600-6 7.500-6s6.700 2 7.500 6"/>',deal:'<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>',board:'<path d="M4 4h4v15H4zM10 4h4v9h-4zM16 4h4v12h-4z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M12 7.500V12l3 2"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',date:'<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V6M16 3.500V6"/>',plus:'<path d="M12 5v14M5 12h14"/>',hollow:'<circle cx="12" cy="12" r="8" stroke-dasharray="4 3.500"/>',swap:'<path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12.5L5 16l4 4"/>',move:'<path d="M5 12h14M14 7l5 5-5 5"/>'};
function icon(k){return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`}
function sidebar(v,page){const L=[['Dashboard','dash',`${v}-dashboard.html`],['Organizations','org','#'],['Contacts','person','#'],['Deals','deal','#'],['Pipeline','board',`${v}-pipeline.html`]];
 return `<aside><div class="brandname">Accountable</div><nav>${L.map(([n,i,h])=>`<a href="${h}"${n===page?' aria-current="page"':''}>${icon(i)}${n}</a>`).join('')}</nav><p class="sample">You're using sample data. <button class="link">Clear it</button></p></aside>`}
const helpBtn=()=>`<button class="btn white help">${icon('help')}History and help</button>`;
const tick=i=>i.none?`<button class="iconbtn" aria-label="Add a next step for ${i.todo}" title="Add a next step">${icon('plus')}</button>`:`<button class="tick" aria-label="Mark done: ${i.todo}" title="Mark done">${icon('check')}</button>`;
const dateBtn=i=>i.none?`<button class="link add">Add next step</button>`:`<button class="iconbtn" aria-label="Change date: ${i.todo}" title="Change date">${icon('date')}</button>`;
const words=['Nothing is','One thing is','Two things are','Three things are','Four things are'],few=['none','one','two','three','four'];
const summary=()=>{const a=groups[0][1].length,b=groups[1][1].length;return `${words[a]} overdue, and ${few[b]} ${b===1?'is':'are'} due today.`};
const recent=n=>`<ul class="act">${activity.slice(0,n).map(([a,b,c])=>`<li><b>${a}</b><small>${b}. <span class="n">${c}</span></small></li>`).join('')}</ul>`;

/* Charts. Won figures use Won's color. Exact values on hover, on focus, or as a table. */
function lineSvg(w,h){const L=40,B=24,T=22,max=40000,x=k=>L+(w-L-14)*(k/11),y=v=>T+(h-T-B)*(1-v/max),pts=months.map((m,k)=>[x(k),y(m.revenue)]),peak=months.reduce((a,m,k)=>m.revenue>months[a].revenue?k:a,0);
 return [0,10000,20000,30000,40000].map(v=>`<line x1="${L}" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="var(--hair)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${v?'$'+v/1000+'k':'$0'}</text>`).join('')
 +`<path d="M${pts.map(p=>p.join()).join('L')}L${x(11)},${y(0)}L${x(0)},${y(0)}Z" fill="var(--won)" opacity=".08"/><path d="M${pts.map(p=>p.join()).join('L')}" fill="none" stroke="var(--won)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
 +(w<360?[11]:[peak,11]).map(k=>`<circle cx="${x(k)}" cy="${y(months[k].revenue)}" r="5" fill="var(--won)" stroke="#fff" stroke-width="2"/><text class="strong" x="${k===11?x(k)+6:x(k)}" y="${y(months[k].revenue)-11}" text-anchor="${k===11?'end':'middle'}">${money(months[k].revenue)}</text>`).join('')
 +axis(w,h,x,w<430)+hits(w,h,x,m=>money(m.revenue))}
function barSvg(w,h){const L=22,B=24,T=22,max=3,band=(w-L)/12,x=k=>L+band*(k+.5),y=v=>T+(h-T-B)*(1-v/max),bw=Math.min(20,band*.55);
 return [0,1,2,3].map(v=>`<line x1="${L}" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="var(--hair)"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')
 +months.map((m,k)=>m.count?`<path d="M${x(k)-bw/2},${y(0)}V${y(m.count)+4}q0,-4 4,-4h${bw-8}q4,0 4,4V${y(0)}Z" fill="var(--won)"/>`:'').join('')+axis(w,h,x,w<430)+hits(w,h,x,m=>plural(m.count,'deal'))}
const axis=(w,h,x,thin)=>months.map((m,k)=>thin&&k%2===0?'':`<text x="${x(k)}" y="${h-4}" text-anchor="middle">${m.name}</text>`).join('');
const hits=(w,h,x,f)=>{const b=x(1)-x(0);return months.map((m,k)=>`<rect class="hit" tabindex="0" x="${x(k)-b/2}" y="0" width="${b}" height="${h}" data-tip="${m.name}${k===11?' so far':''}: ${f(m)}" aria-label="${m.name}: ${f(m)}"/>`).join('')};
function chart(id,title,note,svg,cell){const el=document.getElementById(id);let table=false;
 const draw=()=>{const box=el.querySelector('.chart');if(table)box.innerHTML=`<table class="n">${months.map(m=>`<tr><td>${m.name}</td><td>${cell(m)}</td></tr>`).join('')}</table>`;
  else{const w=box.clientWidth,h=+el.dataset.h||190;box.innerHTML=`<svg width="${w}" height="${h}" role="group" aria-label="${title}">${svg(w,h)}</svg>`}};
 el.innerHTML=`<div class="charthead"><div><h3>${title}</h3><p class="quiet" style="font-size:13px">${note}</p></div><button>Show as table</button></div><div class="chart"></div>`;
 el.querySelector('button').onclick=e=>{table=!table;e.target.textContent=table?'Show as chart':'Show as table';draw()};draw();addEventListener('resize',draw)}
function charts(){chart('revenue','Revenue won by month','Last 12 months. December so far.',lineSvg,m=>money(m.revenue));chart('count','Deals won by month','Last 12 months. December so far.',barSvg,m=>m.count)}
document.addEventListener('DOMContentLoaded',()=>{const t=document.createElement('div');t.id='tip';document.body.append(t);
 const show=e=>{const h=e.target.closest?.('[data-tip]');if(!h){t.style.opacity=0;return}const r=h.getBoundingClientRect();t.textContent=h.dataset.tip;t.style.left=r.left+r.width/2+'px';t.style.top=Math.max(40,r.top+20)+'px';t.style.opacity=1};
 addEventListener('mouseover',show);addEventListener('focusin',show)});

/* Pipeline card, shared content (P2, P6). Each mockup styles it. */
const cardHtml=d=>`<li><div class="card"><strong><a href="#">${d.name}</a></strong><button class="iconbtn move" aria-label="Change stage: ${d.name}" title="Change stage">${icon('swap')}</button><span class="org">${d.org}</span><span class="row"><span class="n v">${money(d.value)}</span><span class="n quiet d">${short(d.close)}</span></span>${late(d)?`<span class="label">${plural(late(d),'day')} late</span>`:''}${isOpen(d)&&!d.due?`<span class="nostep">${icon('hollow')}No next step</span>`:''}</div></li>`;
const cardsFor=s=>byStage(s).map(cardHtml).join('');

/* Mockup D: each stage has a shape as well as a color (spec B3). Won is New's quarter circle four times, with a star between them. */
const SHAPE={New:'M0 24V0A24 24 0 0 1 24 24Z',Qualified:'M0 24L12 0L24 24Z',Proposal:'M0 0H24V24H0Z',Negotiation:'M12 0A12 12 0 0 1 12 24A12 12 0 0 1 12 0Z',Won:'M0 0H12A12 12 0 0 1 0 12ZM24 0V12A12 12 0 0 1 12 0ZM24 24H12A12 12 0 0 1 24 12ZM0 24V12A12 12 0 0 1 12 24Z',Lost:'M0 24A12 12 0 0 1 24 24Z'};
const shape=(s,size,fill=color(s))=>`<svg class="shape" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="${fill}" d="${SHAPE[s]}"/></svg>`;
