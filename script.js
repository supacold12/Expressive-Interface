const canvas = document.getElementById('radar');
const ctx = canvas.getContext('2d');
const feed = document.getElementById('feed');
const states = [
    ['SIGNAL LOST', 'Somewhere in Gotham, someone is calling.', 'Move the scanner. Hold position near the signal.', ''],
    ['THE CITY IS CALLING', 'An encrypted transmission has been intercepted.', 'Press and hold the feed to decrypt it.', 'sign.jpg'],
    ['IDENTITY UNKNOWN', 'Three classified records are hidden in the armory.', 'Move across the markers to scan all three records.', 'bunker.jpg'],
    ['NOTHING ESCAPES THE EYE', 'Extend the network across the city.', 'Tap five different locations to activate surveillance nodes.', 'rooftop.jpg'],
    ['WHO WATCHES THE WATCHER?', 'The network has been watching its operator.', 'Move the scanner. Purge the session to erase your activity.', '']
];
const get = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let state = 0, w, h, x, y, angle = 0, last = 0, progress = 0;
let active = false, holding = false, completed = false, moves = 0, clicks = 0;
let started = Date.now(), nodes = [], ripples = [], records = [], trail = [];
const spots = [[.35,.32,'ARMOR'], [.65,.42,'BIOMETRICS'], [.48,.62,'IDENTITY']];
function resize() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width; h = rect.height;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    x = w / 2; y = h / 2;
}
function applyState() {
    const s = states[state];
    get('state').textContent = 'STATE 0' + (state + 1) + ' / 05';
    get('title').textContent = s[0];
    get('description').textContent = s[1];
    get('hint').textContent = s[2];
    get('status').textContent = ['SEARCHING','ENCRYPTED','CLASSIFIED','LIVE NETWORK','OPERATOR DETECTED'][state];
    feed.style.opacity = s[3] ? 1 : 0;
    if (s[3]) feed.src = s[3];
    feed.style.filter = state === 1 ? 'blur(20px) brightness(.4)' : 'brightness(.7)';
    progress = 0; completed = false; holding = false; active = false; ripples = [];
    get('progress').style.width = '0%';
}
function next() { if (state < 4) { state++; applyState(); } }
function move(e) {
    const r = canvas.getBoundingClientRect();
    x = Math.max(0,Math.min(w,e.clientX-r.left));
    y = Math.max(0,Math.min(h,e.clientY-r.top));
    active = true; moves++;
    trail.push([x/w,y/h]); if (trail.length > 100) trail.shift();
}
function interact() {
    clicks++; active = true; holding = true;
    ripples.push({x:x,y:y,r:5,a:1});
    if (completed && state === 1) { next(); return; }
    if (state === 3 && !nodes.some(n => Math.hypot(n[0]*w-x,n[1]*h-y)<24)) {
        nodes.push([x/w,y/h]);
        if (nodes.length === 5) next();
    }
}
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointerdown', e => { move(e); canvas.setPointerCapture(e.pointerId); interact(); });
canvas.addEventListener('pointerup', () => { holding = false; });
canvas.addEventListener('pointercancel', () => { holding = false; active = false; });
canvas.addEventListener('pointerleave', () => { if (!holding) active = false; });
canvas.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(e.code)) return;
    e.preventDefault(); active = true;
    if (e.code === 'ArrowLeft') x -= 15;
    if (e.code === 'ArrowRight') x += 15;
    if (e.code === 'ArrowUp') y -= 15;
    if (e.code === 'ArrowDown') y += 15;
    x = Math.max(0,Math.min(w,x)); y = Math.max(0,Math.min(h,y));
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) interact();
    else { moves++; trail.push([x/w,y/h]); if (trail.length > 100) trail.shift(); }
});
canvas.addEventListener('keyup', () => holding = false);
window.addEventListener('blur', () => { holding = false; active = false; });
get('purge').addEventListener('click', () => {
    state = 0; moves = 0; clicks = 0; angle = 0; started = Date.now();
    nodes = []; records = []; trail = []; x = w/2; y = h/2; applyState();
});
function circle(a,b,r) { ctx.beginPath(); ctx.arc(a,b,r,0,Math.PI*2); ctx.stroke(); }
function line(a,b,c,d) { ctx.beginPath(); ctx.moveTo(a,b); ctx.lineTo(c,d); ctx.stroke(); }
function animate(t) {
    const dt = Math.min(.05,(t-last)/1000); last = t;
    ctx.clearRect(0,0,w,h);
    const color = state === 4 ? '#c76a60' : '#b9a477';
    const cx = w/2, cy = h*.42, radius = Math.min(w*.42,h*.34);
    let metric = '', amount = 0;
    ctx.strokeStyle = '#52665a'; ctx.lineWidth = 1; ctx.globalAlpha = .45;
    for (let i=1;i<=4;i++) circle(cx,cy,radius*i/4);
    line(cx-radius,cy,cx+radius,cy); line(cx,cy-radius,cx,cy+radius);
    if (!reduced) angle += dt*(state === 3 ? 1+nodes.length*.5 : 1.2);
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(angle); ctx.strokeStyle = color; line(0,0,radius,0); ctx.restore();
    ctx.globalAlpha = 1; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.font = '12px monospace';
    if (state === 0) {
        const tx = w*.72, ty = h*.28;
        const distance = Math.hypot(x-tx,y-ty);
        const strength = active ? Math.max(0,1-distance/(Math.min(w,h)*.65)) : 0;
        if (strength > .4) circle(tx,ty, reduced ? 12 : 12+Math.sin(t/180)*4);
        if (active && distance < 30) progress += dt/2; else progress = Math.max(0,progress-dt);
        metric = 'SIGNAL ' + Math.round(strength*100) + '%'; amount = progress;
        if (progress >= 1) next();
    } else if (state === 1) {
        if (holding && !completed) progress = Math.min(1,progress+dt/2.5);
        feed.style.filter = 'blur('+(20*(1-progress))+'px) brightness('+(.4+.5*progress)+')';
        amount = progress; metric = 'DECRYPTION '+Math.round(progress*100)+'%';
        if (progress >= 1 && !completed) { completed = true; get('status').textContent = 'TRANSMISSION DECRYPTED'; get('hint').textContent = 'Release, then tap the feed to enter the armory.'; }
    } else if (state === 2) {
        ctx.fillStyle = 'rgba(5,8,8,.65)'; ctx.fillRect(0,0,w,h);
        if (active) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(x,y,65,0,Math.PI*2); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
        ctx.fillStyle = color;
        spots.forEach((s,i) => {
            const a=s[0]*w,b=s[1]*h;
            if (active && Math.hypot(x-a,y-b)<32 && !records.includes(i)) records.push(i);
            circle(a,b,12); ctx.fillText(records.includes(i)?s[2]:'?',a-10,b-20);
        });
        amount = records.length/3; metric = 'RECORDS '+records.length+'/3';
        if (records.length === 3) { if (!completed) { completed=true; progress=t; get('status').textContent='RECORDS SYNCED'; } if(t-progress>1000) next(); }
    } else if (state === 3) {
        nodes.forEach((n,i) => { nodes.slice(0,i).forEach(m => line(n[0]*w,n[1]*h,m[0]*w,m[1]*h)); circle(n[0]*w,n[1]*h,10); ctx.fillRect(n[0]*w-2,n[1]*h-2,4,4); });
        amount=nodes.length/5; metric='COVERAGE '+nodes.length*20+'%';
    } else {
        ctx.globalAlpha=.35;
        trail.forEach((p,i) => { if(i) line(trail[i-1][0]*w,trail[i-1][1]*h,p[0]*w,p[1]*h); });
        ctx.globalAlpha=1; circle(x,y,35); circle(x,y,48);
        ctx.fillStyle='#e0c2b9'; ctx.font='13px monospace';
        ctx.fillText('OPERATOR ACTIVITY',16,26);
        ctx.fillText('MOVEMENTS: '+moves,16,47);
        ctx.fillText('INTERACTIONS: '+clicks,16,66);
        ctx.fillText('SESSION: '+Math.floor((Date.now()-started)/1000)+' SEC',16,85);
        ctx.fillText('NODES: '+nodes.length,16,104);
        metric='TRACKING OPERATOR'; amount=1;
    }
    if(active) { ctx.strokeStyle=color; ctx.globalAlpha=.65; line(x,0,x,h); line(0,y,w,y); circle(x,y,18); }
    for(let i=ripples.length-1;i>=0;i--) { const r=ripples[i]; ctx.globalAlpha=Math.max(0,r.a); circle(r.x,r.y,r.r); r.r+=dt*100; r.a-=dt*1.5; if(r.a<=0) ripples.splice(i,1); }
    ctx.globalAlpha=1;
    get('coords').textContent='X: '+Math.round(x)+' Y: '+Math.round(y);
    get('metric').textContent=metric; get('progress').style.width=Math.min(100,Math.max(0,amount*100))+'%';
    requestAnimationFrame(animate);
}
window.addEventListener('resize',resize);
resize(); applyState(); requestAnimationFrame(animate);
