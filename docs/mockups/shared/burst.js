/* Mockups E and F: the sunburst. One line per next step, from the center outwards.
   Length is when it's due, on one even scale of days. The area of the dot is the deal's value. Mockup only, not app code. */
// SIZE, set by each page: today = radius of the sun, day = length of one day, rim = where deals without a date sit, dot = radius of the largest deal.
const maxValue=Math.max(...open.map(d=>d.value));
const far=due=>SIZE.today+SIZE.day*Math.max(-7,Math.min(19,days(due,TODAY)));      // shorter is sooner; over a week late, or almost three weeks away, stops there
const dot=v=>v?Math.max(4,SIZE.dot*Math.sqrt(v/maxValue)):4.5;
const now=[...groups[0][1],...groups[1][1]],rank=i=>now.indexOf(i)+1;    // overdue and today, numbered in the order to do them
const dated=[...steps].sort(byDue),undated=groups[2][1];
const why=i=>i.none?'No next step':days(i.due,TODAY)<0?`Overdue by ${plural(-days(i.due,TODAY),'day')}`:days(i.due,TODAY)===0?'Due today':`Due ${short(i.due)}`;
const tipOf=i=>`${i.none?'':i.todo+'. '}${i.deal?i.deal.name+', ':''}${i.org}${i.deal?', '+money(i.deal.value):''}. ${why(i)}`;
// a: angle in degrees, 0 at the top, clockwise
function ray(i,a){const t=a*Math.PI/180,r=i.none?SIZE.rim:far(i.due),x=r*Math.sin(t),y=-r*Math.cos(t),s=dot(i.deal?.value),n=rank(i),state=i.none?'none':i.due<TODAY?'over':'';
 return `<g class="ray ${state}">${i.none?'':`<line x2="${x}" y2="${y}"/>`}<circle class="dot" cx="${x}" cy="${y}" r="${i.none?s-1:s}"/>${n?`<text x="${x}" y="${y+4.6}" text-anchor="middle">${n}</text>`:''}<circle class="reachable" tabindex="0" role="img" data-tip="${tipOf(i)}" aria-label="${tipOf(i)}" cx="${x}" cy="${y}" r="${Math.max(s,13)}"/></g>`}
const mark=i=>`<button class="tick num" aria-label="Mark done: ${i.todo}" title="Mark done"><b>${rank(i)}</b>${icon('check')}</button>`;
