'use strict';
/* ══════════════════════════════════════════════════════
   SOCIAL POSTER GENERATOR — v1
   Motor de layout reescrito com sistema de ZONAS.
   A peça é dividida em regiões verticais com alturas
   proporcionais fixas. Conteúdo alocado dentro das zonas,
   nunca empilhado linearmente sem âncora.
   ══════════════════════════════════════════════════════ */

var G = { orange:'#E16E1A', amber:'#E5B92B', green:'#81C458', teal:'#2ED9C3', navy:'#2D4F76' };
function R(n){ return Math.round(n); }
function rgba(h,a){ var c=hex2rgb(h); return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'; }
function hex2rgb(h){ return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; }
function tc(mode,a){ return mode==='dark'?'rgba(255,255,255,'+a+')':'rgba(28,20,8,'+(a*.92)+')'; }

var FORMATS = {
  instagram:{ w:1080, h:1350, label:'1080 × 1350 px', ftype:'portrait'  },
  story:    { w:1080, h:1920, label:'1080 × 1920 px', ftype:'story'     },
  square:   { w:1080, h:1080, label:'1080 × 1080 px', ftype:'square'    },
  tv:       { w:1920, h:1080, label:'1920 × 1080 px', ftype:'landscape' },
  banner:   { w:1200, h: 628, label:'1200 × 628 px',  ftype:'landscape' },
  a4:       { w:2480, h:3508, label:'2480 × 3508 px', ftype:'a4'        }
};

var PRESETS = {
  vivo:         { bgV:'radial', noise:.044, orbSc:1.0, gradTitle:true,  barFoot:false, accent:false },
  institucional:{ bgV:'dark',  noise:.020, orbSc:.50, gradTitle:false, barFoot:true,  accent:false },
  minimo:       { bgV:'black', noise:.010, orbSc:0,   gradTitle:false, barFoot:false, accent:true  }
};

var ST = {
  fmt:'instagram', mode:'dark', logo:'white', preset:'vivo',
  tog:{ logo:true, selo:true, desc:true, qr:true, cta:true, rodape:true, orbs:true }
};
var D = {};
var DEFS = {
  tag:'FEATURED CAMPAIGN',
  titulo:'Launch something worth sharing.',
  descricao:'Use this sample generator to create polished social assets with flexible formats, strong hierarchy and optional QR-driven calls to action.',
  url:'https://example.com/event-page',
  cta:'Scan the code to explore the full experience.',
  rodape:'example.com/live-event'
};

/* ── Init ───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function(){
  D = {
    tag:$('tag'),titulo:$('titulo'),descricao:$('descricao'),
    url:$('url'),cta:$('cta'),rodape:$('rodape'),
    canvas:$('posterCanvas'),
    formatGrid:$('formatGrid'),modeCtrl:$('modeCtrl'),
    logoCtrl:$('logoCtrl'),presetChips:$('presetChips'),presetHint:$('presetHint'),
    previewHint:$('previewHint'),
    tagCnt:$('tagCnt'),titCnt:$('titCnt'),descCnt:$('descCnt'),
    renderBtn:$('renderBtn'),downloadBtn:$('downloadBtn'),
    copyUrlBtn:$('copyUrlBtn'),fillDefaultBtn:$('fillDefaultBtn'),
    feedback:$('feedback'),
    togLogo:$('togLogo'),togSelo:$('togSelo'),togDesc:$('togDesc'),
    togQr:$('togQr'),togCta:$('togCta'),togRodape:$('togRodape'),togOrbs:$('togOrbs')
  };
  bindAll(); fillDefaults(); render();
});
function $(id){ return document.getElementById(id); }

var HINTS = {
  vivo:'Campo de cor pleno · headline em gradiente · QR central',
  institucional:'Grid de colunas · composição estável · barra de cor',
  minimo:'Tipografia soberana · silêncio visual · QR integrado'
};

function bindAll(){
  [D.tag,D.titulo,D.descricao,D.url,D.cta,D.rodape].forEach(function(el){
    if(!el) return;
    el.addEventListener('input',debounce(function(){ updateCnts(); render(); },180));
  });
  segBind(D.formatGrid,'.fmt',function(el){
    ST.fmt=el.dataset.fmt;
    if(D.previewHint) D.previewHint.textContent=FORMATS[ST.fmt].label;
  });
  segBind(D.modeCtrl,'.seg__b',function(el){ ST.mode=el.dataset.val; });
  segBind(D.logoCtrl,'.seg__b',function(el){ ST.logo=el.dataset.val; });
  segBind(D.presetChips,'.chip',function(el){
    ST.preset=el.dataset.preset;
    if(D.presetHint) D.presetHint.textContent=HINTS[el.dataset.preset]||'';
  });
  var tm={togLogo:'logo',togSelo:'selo',togDesc:'desc',togQr:'qr',togCta:'cta',togRodape:'rodape',togOrbs:'orbs'};
  Object.keys(tm).forEach(function(id){
    var el=D[id]; if(!el) return;
    el.addEventListener('change',function(){ ST.tog[tm[id]]=el.checked; render(); });
  });
  if(D.renderBtn)   D.renderBtn.addEventListener('click',function(){ render(); toast('Prévia atualizada.'); });
  if(D.downloadBtn) D.downloadBtn.addEventListener('click',function(){
    render().then(function(){ dl('social-poster-'+ST.fmt+'.png'); }).catch(function(){ toast('Erro.'); });
  });
  if(D.copyUrlBtn)  D.copyUrlBtn.addEventListener('click',async function(){
    try{ await navigator.clipboard.writeText((D.url&&D.url.value||'').trim()); toast('URL copiada.'); }
    catch(_){ toast('Não foi possível copiar.'); }
  });
  if(D.fillDefaultBtn) D.fillDefaultBtn.addEventListener('click',function(){ fillDefaults(); render(); toast('Exemplo carregado.'); });
}
function segBind(parent,sel,cb){
  if(!parent) return;
  parent.addEventListener('click',function(e){
    var btn=e.target.closest(sel); if(!btn) return;
    parent.querySelectorAll(sel).forEach(function(b){ b.classList.remove('active'); });
    btn.classList.add('active'); cb(btn); render();
  });
}
function fillDefaults(){ Object.keys(DEFS).forEach(function(k){ if(D[k]) D[k].value=DEFS[k]; }); updateCnts(); }
function gd(){ return {tag:vv('tag'),titulo:vv('titulo'),descricao:vv('descricao'),url:vv('url'),cta:vv('cta'),rodape:vv('rodape')}; }
function vv(id){ return D[id]?D[id].value.trim():''; }
function updateCnts(){ cnt(D.tag,D.tagCnt,50); cnt(D.titulo,D.titCnt,90); cnt(D.descricao,D.descCnt,220); }
function cnt(el,c,max){ if(!el||!c) return; var n=el.value.length; c.textContent=n+'/'+max; c.classList.toggle('warn',n>max*.82); }
function toast(msg){ if(!D.feedback) return; D.feedback.textContent=msg; D.feedback.classList.remove('hidden'); clearTimeout(toast._t); toast._t=setTimeout(function(){ D.feedback.classList.add('hidden'); },2600); }
function debounce(fn,w){ var t; return function(){ clearTimeout(t); var a=arguments; t=setTimeout(function(){ fn.apply(null,a); },w); }; }
function dl(name){ var a=document.createElement('a'); a.href=D.canvas.toDataURL('image/png'); a.download=name; document.body.appendChild(a); a.click(); a.remove(); }

/* ══════════════════════════════════════════════════════
   PRIMITIVAS
   ══════════════════════════════════════════════════════ */
function rrPath(ctx,x,y,w,h,r){
  var rr=Math.min(r,w/2,h/2);
  ctx.beginPath(); ctx.moveTo(x+rr,y);
  ctx.lineTo(x+w-rr,y); ctx.quadraticCurveTo(x+w,y,x+w,y+rr);
  ctx.lineTo(x+w,y+h-rr); ctx.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);
  ctx.lineTo(x+rr,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-rr);
  ctx.lineTo(x,y+rr); ctx.quadraticCurveTo(x,y,x+rr,y); ctx.closePath();
}
function fillRR(ctx,x,y,w,h,r,fill){ rrPath(ctx,x,y,w,h,r); ctx.fillStyle=fill; ctx.fill(); }

/* Mede e faz wrap */
function wrapLines(ctx,text,maxW,font){
  ctx.font=font;
  var words=String(text||'').split(/\s+/).filter(Boolean),lines=[],cur='';
  words.forEach(function(w){
    var t=cur?cur+' '+w:w;
    if(ctx.measureText(t).width>maxW&&cur){ lines.push(cur); cur=w; } else cur=t;
  });
  if(cur) lines.push(cur);
  return lines;
}

/* Maior fonte que caiba em maxLines dentro de maxW */
function fitFont(ctx,text,maxW,maxLines,fam,wt,startPx,minPx){
  for(var sz=startPx;sz>=minPx;sz-=(sz>60?4:sz>30?2:1)){
    var f=wt+' '+sz+'px '+fam;
    var lines=wrapLines(ctx,text,maxW,f);
    if(lines.length<=maxLines) return {font:f,size:sz,lines:lines};
  }
  var fb=wt+' '+minPx+'px '+fam;
  return {font:fb,size:minPx,lines:wrapLines(ctx,text,maxW,fb).slice(0,maxLines)};
}

function bh(lines,sz,lhm){ /* block height — baseline do primeiro ao último */
  if(!lines||!lines.length) return 0;
  return (lines.length-1)*R(sz*lhm)+sz;
}

/* Desenha bloco. Retorna y APÓS o bloco (baseline final + lh). */
function tb(ctx,lines,x,y,sz,lhm,align,fill,font){
  var lh=R(sz*lhm);
  ctx.save(); ctx.font=font; ctx.fillStyle=fill; ctx.textAlign=align;
  lines.forEach(function(l){ ctx.fillText(l,x,y); y+=lh; });
  ctx.restore(); return y;
}

/* Headline em gradiente. Retorna y após. */
function gb(ctx,lines,cx,y,sz,lhm,font,x0,x1){
  var lh=R(sz*lhm);
  var g=ctx.createLinearGradient(x0,0,x1,0);
  g.addColorStop(0,G.green); g.addColorStop(.35,G.teal); g.addColorStop(.68,G.amber); g.addColorStop(1,G.orange);
  ctx.save(); ctx.font=font; ctx.fillStyle=g; ctx.textAlign='center';
  lines.forEach(function(l){ ctx.fillText(l,cx,y); y+=lh; });
  ctx.restore(); return y;
}

function noise(ctx,W,H,a){
  var d=ctx.getImageData(0,0,W,H),p=d.data;
  for(var i=0;i<p.length;i+=4){ var nv=(Math.random()-.5)*255*a; p[i]+=nv; p[i+1]+=nv; p[i+2]+=nv; }
  ctx.putImageData(d,0,0);
}

/* ══════════════════════════════════════════════════════
   FUNDOS
   ══════════════════════════════════════════════════════ */
function drawBg(ctx,W,H,bgV){
  if(bgV==='radial'){
    ctx.fillStyle='#1e1e2a'; ctx.fillRect(0,0,W,H);
    var g1=ctx.createRadialGradient(W*-.04,H*-.03,0,W*-.04,H*-.03,W*.98);
    g1.addColorStop(0,rgba(G.green,.90)); g1.addColorStop(.32,rgba(G.teal,.55)); g1.addColorStop(.60,rgba(G.navy,.65)); g1.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g1; ctx.fillRect(0,0,W,H);
    var g2=ctx.createRadialGradient(W*1.05,H*1.04,0,W*1.05,H*1.04,W*.82);
    g2.addColorStop(0,rgba(G.orange,.78)); g2.addColorStop(.30,rgba(G.amber,.35)); g2.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g2; ctx.fillRect(0,0,W,H);
    var gc=ctx.createRadialGradient(W*.5,H*.52,0,W*.5,H*.52,W*.46);
    gc.addColorStop(0,rgba(G.navy,.50)); gc.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gc; ctx.fillRect(0,0,W,H);
  } else if(bgV==='dark'){
    ctx.fillStyle='#17171f'; ctx.fillRect(0,0,W,H);
    var gd=ctx.createRadialGradient(W*.88,H*.12,0,W*.88,H*.12,W*.58);
    gd.addColorStop(0,rgba(G.teal,.07)); gd.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gd; ctx.fillRect(0,0,W,H);
    var gd2=ctx.createRadialGradient(W*.12,H*.88,0,W*.12,H*.88,W*.48);
    gd2.addColorStop(0,rgba(G.orange,.06)); gd2.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gd2; ctx.fillRect(0,0,W,H);
  } else if(bgV==='black'){
    ctx.fillStyle='#0f0f12'; ctx.fillRect(0,0,W,H);
  } else {
    ctx.fillStyle='#f6f6f3'; ctx.fillRect(0,0,W,H);
    var gl=ctx.createRadialGradient(W*.94,H*.06,0,W*.94,H*.06,W*.56);
    gl.addColorStop(0,rgba(G.orange,.11)); gl.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gl; ctx.fillRect(0,0,W,H);
    var gl2=ctx.createRadialGradient(W*.06,H*.9,0,W*.06,H*.9,W*.44);
    gl2.addColorStop(0,rgba(G.green,.10)); gl2.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=gl2; ctx.fillRect(0,0,W,H);
  }
}

/* ══════════════════════════════════════════════════════
   ORNAMENTOS
   ══════════════════════════════════════════════════════ */
function orbGrd(ctx,cx,cy,R2){
  var g=ctx.createRadialGradient(cx-R2*.28,cy-R2*.28,0,cx,cy,R2*1.2);
  g.addColorStop(0,G.orange); g.addColorStop(.28,G.amber); g.addColorStop(.55,G.green); g.addColorStop(.82,G.teal); g.addColorStop(1,G.navy);
  return g;
}
function star8(ctx,cx,cy,R2,r,alpha,grd){
  var n=8,step=Math.PI/n;
  ctx.save(); ctx.globalAlpha=alpha; ctx.fillStyle=grd; ctx.beginPath();
  for(var i=0;i<2*n;i++){
    var rad=(i%2===0)?R2:r, ang=-Math.PI/2+i*step;
    if(i===0) ctx.moveTo(cx+rad*Math.cos(ang),cy+rad*Math.sin(ang));
    else ctx.lineTo(cx+rad*Math.cos(ang),cy+rad*Math.sin(ang));
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function curveLoop(ctx,cx,cy,size,alpha,grd){
  ctx.save(); ctx.globalAlpha=alpha; ctx.strokeStyle=grd;
  ctx.lineWidth=size*.095; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(cx-size*.14,cy+size*.08,size*.18,Math.PI*.6,Math.PI*2.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx+size*.1,cy-size*.14,size*.2,Math.PI*1.15,Math.PI*-.15,true); ctx.stroke();
  ctx.restore();
}
function arcStroke(ctx,cx,cy,R2,a0,a1,alpha,lw,grd){
  ctx.save(); ctx.globalAlpha=alpha; ctx.strokeStyle=grd; ctx.lineWidth=lw; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(cx,cy,R2,a0,a1); ctx.stroke(); ctx.restore();
}
function drawOrbs(ctx,W,H,bgV,orbSc){
  if(!orbSc) return;
  if(bgV==='radial'){
    star8(ctx,W*-.04,H*-.03,W*.28*orbSc,W*.11*orbSc,.84,orbGrd(ctx,W*-.04,H*-.03,W*.28*orbSc));
    curveLoop(ctx,W*.92,H*.88,W*.28*orbSc,.72,orbGrd(ctx,W*.92,H*.88,W*.28*orbSc));
    star8(ctx,W*1.02,H*.2,W*.09*orbSc,W*.035*orbSc,.38,orbGrd(ctx,W*1.02,H*.2,W*.09*orbSc));
  } else if(bgV==='dark'){
    var ag=ctx.createLinearGradient(W*.65,0,W,H*.3);
    ag.addColorStop(0,rgba(G.teal,.70)); ag.addColorStop(1,rgba(G.green,.28));
    arcStroke(ctx,W*1.05,H*-.05,W*.3*orbSc,-Math.PI*1.22,-Math.PI*.52,.45,W*.034*orbSc,ag);
    star8(ctx,W*-.02,H*1.02,W*.10*orbSc,W*.04*orbSc,.28,orbGrd(ctx,W*-.02,H*1.02,W*.10*orbSc));
  } else if(bgV==='light'){
    var ag2=ctx.createLinearGradient(0,0,W*.26,H*.24);
    ag2.addColorStop(0,rgba(G.green,.88)); ag2.addColorStop(1,rgba(G.teal,.66));
    arcStroke(ctx,W*-.04,H*.1,W*.18*orbSc,-Math.PI*.08,Math.PI*.72,.88,W*.038*orbSc,ag2);
    star8(ctx,W*1.04,H*.9,W*.12*orbSc,W*.048*orbSc,.70,orbGrd(ctx,W*1.04,H*.9,W*.12*orbSc));
  }
}

function colorBar(ctx,W,y,h){
  var g=ctx.createLinearGradient(0,0,W,0);
  g.addColorStop(0,G.orange); g.addColorStop(.22,G.amber); g.addColorStop(.48,G.green); g.addColorStop(.72,G.teal); g.addColorStop(1,G.navy);
  ctx.fillStyle=g; ctx.fillRect(0,y,W,h);
}
function rule(ctx,y,x0,x1,mode){
  var g=ctx.createLinearGradient(x0,0,x1,0);
  var mid=mode==='dark'?'rgba(255,255,255,.11)':rgba(G.navy,.09);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.5,mid); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.save(); ctx.strokeStyle=g; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(x1,y); ctx.stroke(); ctx.restore();
}

function drawLogo(ctx,x,y,sz,variant,align){
  ctx.save(); ctx.textAlign=align||'center'; ctx.font='900 '+sz+'px Nunito, sans-serif';
  ctx.fillStyle=variant==='orange'?G.orange:variant==='dark'?G.navy:'#ffffff';
  ctx.fillText('STUDIO',x,y); ctx.restore();
}
function drawTagline(ctx,x,y,sz,mode,align){
  ctx.save(); ctx.textAlign=align||'center'; ctx.font='300 '+sz+'px Nunito Sans, sans-serif';
  ctx.fillStyle=mode==='dark'?'rgba(255,255,255,.58)':rgba(G.navy,.62);
  ctx.fillText('shareable poster system',x,y); ctx.restore();
}

/* Selo pill. Retorna altura consumida. */
function drawSelo(ctx,x,y,text,mode,s,align){
  var txt=String(text||'').toUpperCase();
  ctx.save(); ctx.font='700 '+R(17*s)+'px Nunito, sans-serif';
  var tw=ctx.measureText(txt).width+R(44*s), th=R(30*s);
  var bx=align==='center'?x-tw/2:align==='left'?x:x-tw;
  var by=y-R(20*s);
  var gf=ctx.createLinearGradient(bx,0,bx+tw,0);
  gf.addColorStop(0,rgba(G.orange,.2)); gf.addColorStop(1,rgba(G.teal,.16));
  fillRR(ctx,bx,by,tw,th,999,gf);
  rrPath(ctx,bx,by,tw,th,999);
  var sb=ctx.createLinearGradient(bx,0,bx+tw,0);
  sb.addColorStop(0,rgba(G.orange,.5)); sb.addColorStop(1,rgba(G.teal,.4));
  ctx.strokeStyle=sb; ctx.lineWidth=1.2; ctx.stroke();
  ctx.fillStyle=mode==='dark'?'rgba(255,255,255,.88)':rgba(G.navy,.85);
  ctx.textAlign=align;
  var tx=align==='center'?x:align==='left'?x+R(22*s):x-R(22*s);
  ctx.fillText(txt,tx,y); ctx.restore();
  return R(by+th-y+8*s); /* altura consumida desde y-passado até fundo do pill */
}

/* ── QR ─────────────────────────────────────────────── */
async function drawQR(ctx,cx,cy,url,size,mode){
  var pad=R(size*.072),tot=size+pad*2;
  var bx=cx-tot/2, by=cy;
  ctx.save(); ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=size*.28; ctx.shadowOffsetY=size*.06;
  fillRR(ctx,bx,by,tot,tot,R(size*.07),'#ffffff'); ctx.restore();
  var gb2=ctx.createLinearGradient(bx,by,bx+tot,by+tot);
  gb2.addColorStop(0,rgba(G.green,.55)); gb2.addColorStop(.45,rgba(G.teal,.45)); gb2.addColorStop(1,rgba(G.orange,.55));
  rrPath(ctx,bx,by,tot,tot,R(size*.07)); ctx.strokeStyle=gb2; ctx.lineWidth=3; ctx.stroke();
  if(url){
    try{ var qi=await makeQR(url,size); if(qi) ctx.drawImage(qi,bx+pad,by+pad,size,size); }
    catch(_){ qrPH(ctx,cx,by+tot/2,size*.06); }
  } else { qrPH(ctx,cx,by+tot/2,size*.06); }
  return tot;
}
function qrPH(ctx,cx,cy,sz){
  ctx.save(); ctx.font='300 '+R(sz)+'px Nunito Sans, sans-serif';
  ctx.fillStyle='rgba(0,0,0,.28)'; ctx.textAlign='center'; ctx.fillText('Cole uma URL',cx,cy); ctx.restore();
}
function makeQR(url,size){
  return new Promise(function(res,rej){
    if(!url) return rej(new Error('no url'));
    var el=document.createElement('div'); el.style.cssText='position:absolute;left:-9999px;top:-9999px;';
    document.body.appendChild(el);
    try{
      new QRCode(el,{text:url,width:size,height:size,correctLevel:QRCode.CorrectLevel.M});
      setTimeout(function(){
        try{
          var qc=el.querySelector('canvas'); if(qc){ el.remove(); return res(qc); }
          var qi=el.querySelector('img');
          if(qi&&qi.src){ var img=new Image(); img.onload=function(){ el.remove(); res(img); }; img.onerror=function(e){ el.remove(); rej(e); }; img.src=qi.src; return; }
          el.remove(); rej(new Error('QR fail'));
        } catch(e){ el.remove(); rej(e); }
      },320);
    } catch(e){ el.remove(); rej(e); }
  });
}

/* ══════════════════════════════════════════════════════
   SISTEMA DE ZONAS ANCORADAS — PORTRAIT
   ══════════════════════════════════════════════════════

   5 zonas verticais com proporções por preset.
   Cada zona tem Y0 calculado. Conteúdo é alocado
   *dentro* da zona, com margens internas.

   PRESET VIVO        INSTITUCIONAL      MÍNIMO
   BRAND  11%         BRAND  11%         BRAND  10%
   HEAD   27%         HEAD   27%         HEAD   30%
   BODY   27%         BODY   28%         BODY   28%
   ACTION 28%         ACTION 27%         ACTION 25%
   FOOT    7%         FOOT    7%         FOOT    7%

   Diferenças de composição por preset:
   VIVO: alinhamento centrado, headline com gradiente,
         QR grande e centralizado na zona AÇÃO
   INSTITUCIONAL: alinhamento à esquerda, headline sóbria,
         QR à direita (se landscape/square), rodapé com barra
   MÍNIMO: alinhamento à esquerda, tipografia soberana,
         QR menor no quadrante inferior direito, linha de cor
   ══════════════════════════════════════════════════════ */

function zones(H,preset){
  var P={
    vivo:         {brand:.110,head:.265,body:.265,action:.285,foot:.075},
    institucional:{brand:.110,head:.270,body:.275,action:.270,foot:.075},
    minimo:       {brand:.095,head:.300,body:.275,action:.255,foot:.075}
  };
  var p=P[preset]||P.vivo;
  var brand=R(H*p.brand), head=R(H*p.head), body=R(H*p.body), action=R(H*p.action);
  var foot=H-brand-head-body-action;
  return {
    brandY0:0, brandH:brand,
    headY0:brand, headH:head,
    bodyY0:brand+head, bodyH:body,
    actionY0:brand+head+body, actionH:action,
    footY0:brand+head+body+action, footH:foot
  };
}

/* ══════════════════════════════════════════════════════
   PORTRAIT (instagram, story, a4)
   ══════════════════════════════════════════════════════ */
async function renderPortrait(ctx,W,H,data,s,mode,preset,tog){
  var pr=PRESETS[preset];
  var bgV=mode==='dark'?pr.bgV:'light';
  if(tog.orbs) drawOrbs(ctx,W,H,bgV,pr.orbSc);
  if(pr.noise>0) noise(ctx,W,H,pr.noise);

  var Z=zones(H,preset);
  var MX=R(88*s);   /* margem horizontal */
  var CW=W-MX*2;    /* largura útil */
  var CX=W/2;

  /* Alinhamentos por preset */
  var isCenter=(preset==='vivo');
  var hAlign=isCenter?'center':'left';
  var hX=isCenter?CX:MX;

  /* ══ ZONA BRAND ══ */
  if(tog.logo){
    var lsz=R(56*s);
    var lCY=Z.brandY0+R(Z.brandH*.56); /* centro vertical da zona brand */
    drawLogo(ctx,CX,R(lCY+lsz*.38),lsz,ST.logo,'center');
    drawTagline(ctx,CX,R(lCY+lsz*.38+lsz*.22+R(5*s)),R(16*s),mode,'center');
  }

  /* Linha de cor (mínimo): separador brand→head */
  if(preset==='minimo'&&pr.accent){
    colorBar(ctx,W,Z.headY0-R(2*s),R(3*s));
  }

  /* ══ ZONA HEAD ══ */
  /* Margens internas da zona head */
  var hPadT=R(Z.headH*.10); /* padding top interno */
  var hPadB=R(Z.headH*.08); /* padding bottom interno */
  var hInner=Z.headH-hPadT-hPadB;

  var hCursor=Z.headY0+hPadT;

  /* Selo */
  var seloConsumed=0;
  if(tog.selo&&data.tag){
    var sAlign=isCenter?'center':'left';
    var sX=isCenter?CX:MX;
    /* Calcular altura do selo para posicionar corretamente */
    var pillH=R(30*s);
    seloConsumed=drawSelo(ctx,sX,hCursor+R(20*s),data.tag,mode,s,sAlign);
    hCursor+=seloConsumed+R(14*s);
  }

  /* Régua após selo (vivo e institucional) */
  if(preset!=='minimo'){
    rule(ctx,hCursor,MX+R(12*s),W-MX-R(12*s),mode);
    hCursor+=R(18*s);
  }

  /* Headline — ocupa o restante da zona head */
  var headAvail=Z.headY0+Z.headH-hPadB-hCursor;
  /* Tamanhos máximos distintos por preset */
  var maxTSz={vivo:R(78*s),institucional:R(70*s),minimo:R(74*s)}[preset];
  var hf=fitFont(ctx,data.titulo||'',CW,3,'Nunito, sans-serif','900',maxTSz,R(28*s));
  /* Forçar para caber na zona: reduzir linhas se necessário */
  while(hf.lines.length>1&&bh(hf.lines,hf.size,1.12)>headAvail){
    hf=fitFont(ctx,data.titulo||'',CW,hf.lines.length-1,'Nunito, sans-serif','900',maxTSz,R(28*s));
  }
  if(pr.gradTitle&&mode==='dark'){
    gb(ctx,hf.lines,CX,hCursor,hf.size,1.12,hf.font,MX,W-MX);
  } else {
    tb(ctx,hf.lines,hX,hCursor,hf.size,1.12,hAlign,tc(mode,1.0),hf.font);
  }

  /* ══ ZONA BODY ══ */
  var bPadT=R(Z.bodyH*.08);
  var bPadB=R(Z.bodyH*.08);
  var bInner=Z.bodyH-bPadT-bPadB;
  var bCursor=Z.bodyY0+bPadT;

  /* Régua no topo da zona body */
  rule(ctx,Z.bodyY0+R(4*s),MX+R(20*s),W-MX-R(20*s),mode);
  bCursor+=R(8*s);

  /* Desc */
  var descH=0;
  if(tog.desc&&data.descricao){
    var dX=isCenter?CX:MX;
    var dW=isCenter?CW-R(32*s):CW;
    var dAlign=isCenter?'center':'left';
    /* Reservar espaço mínimo para CTA */
    var ctaReserve=(tog.cta&&data.cta)?R(Z.bodyH*.28):0;
    var dAvail=bInner-ctaReserve-R(20*s);
    var df=fitFont(ctx,data.descricao,dW,5,'Nunito Sans, sans-serif','400',R(28*s),R(17*s));
    /* Cortar linhas até caber */
    while(df.lines.length>1&&bh(df.lines,df.size,1.70)>dAvail){
      df.lines=df.lines.slice(0,df.lines.length-1);
    }
    tb(ctx,df.lines,dX,bCursor,df.size,1.70,dAlign,tc(mode,.58),df.font);
    descH=df.lines.length*R(df.size*1.70);
  }

  /* CTA */
  if(tog.cta&&data.cta){
    var cCursor=Z.bodyY0+bPadT+descH+R(16*s);
    /* Garantir que CTA não sai da zona body */
    var cMax=Z.bodyY0+Z.bodyH-bPadB;
    if(cCursor<cMax-R(20*s)){
      var cX=isCenter?CX:MX;
      var cW=isCenter?CW-R(64*s):CW;
      var cAlign=isCenter?'center':'left';
      var cf=fitFont(ctx,data.cta,cW,2,'Nunito, sans-serif','700',R(24*s),R(15*s));
      /* Garantir que não passa do limite da zona */
      if(cCursor+bh(cf.lines,cf.size,1.42)<=cMax){
        tb(ctx,cf.lines,cX,cCursor,cf.size,1.42,cAlign,tc(mode,.72),cf.font);
      }
    }
  }

  /* ══ ZONA AÇÃO — QR ══ */
  if(tog.qr){
    var aH=Z.actionH;
    /* QR: máximo 80% da zona de ação */
    var qrMaxSide=R(aH*.78);
    var qrSide=Math.min(qrMaxSide,R(CW*.54));
    qrSide=Math.max(qrSide,R(90*s));
    var pad2=R(qrSide*.072),tot2=qrSide+pad2*2;
    /* Centrar na zona verticalmente */
    var qrY=Z.actionY0+R((aH-tot2)/2);
    qrY=Math.max(qrY,Z.actionY0+R(8*s));
    await drawQR(ctx,CX,qrY,data.url,qrSide,mode);
  }

  /* ══ ZONA FOOT ══ */
  if(pr.barFoot){ colorBar(ctx,W,Z.footY0,R(8*s)); }
  if(preset==='minimo'&&pr.accent){ colorBar(ctx,W,Z.footY0,R(3*s)); }
  if(tog.rodape&&data.rodape){
    var fy=Z.footY0+R(Z.footH*.55);
    ctx.save(); ctx.textAlign='center'; ctx.font='600 '+R(16*s)+'px Nunito, sans-serif';
    ctx.fillStyle=tc(mode,.35); ctx.fillText(String(data.rodape).slice(0,64),CX,fy); ctx.restore();
  }
}

/* ══════════════════════════════════════════════════════
   LANDSCAPE (tv, banner)
   Coluna texto 54% | Coluna QR 46%
   QR centralizado verticalmente na coluna direita.
   Texto alocado com orçamento rigoroso.
   ══════════════════════════════════════════════════════ */
async function renderLandscape(ctx,W,H,data,s,mode,preset,tog){
  var pr=PRESETS[preset];
  var bgV=mode==='dark'?pr.bgV:'light';
  if(tog.orbs) drawOrbs(ctx,W,H,bgV,pr.orbSc);
  if(pr.noise>0) noise(ctx,W,H,pr.noise);

  var MX=R(64*s);
  var SPLIT=R(W*.535);         /* x onde começa a coluna QR */
  var CTW=SPLIT-MX-R(28*s);   /* largura coluna texto */
  var CTX_=MX;                 /* âncora esquerda texto */
  var CQX=SPLIT+(W-SPLIT-MX)/2; /* centro coluna QR */

  /* Padding vertical */
  var PV=R(H*.095);
  var inner=H-PV*2;

  /* Divisor vertical */
  var dvg=ctx.createLinearGradient(0,PV,0,H-PV);
  dvg.addColorStop(0,'rgba(255,255,255,0)');
  dvg.addColorStop(.5,mode==='dark'?'rgba(255,255,255,.10)':rgba(G.navy,.08));
  dvg.addColorStop(1,'rgba(255,255,255,0)');
  ctx.save(); ctx.strokeStyle=dvg; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(SPLIT,PV); ctx.lineTo(SPLIT,H-PV); ctx.stroke(); ctx.restore();

  /* ── Orçamento para coluna de texto ── */
  /* Cada elemento tem uma reserva proporcional do espaço inner */
  var budgetLogo   =R(inner*.20); /* logo+tagline */
  var budgetSelo   =R(inner*.12); /* selo */
  var budgetRule   =R(inner*.04); /* régua */
  var budgetHead   =R(inner*.32); /* headline */
  var budgetDesc   =R(inner*.20); /* desc */
  var budgetCTA    =R(inner*.12); /* cta */
  /* Total = 100% → sem estouro */

  var ty=PV;

  /* Logo */
  if(tog.logo){
    var lsz=R(38*s);
    drawLogo(ctx,CTX_,ty+lsz,lsz,ST.logo,'left');
    drawTagline(ctx,CTX_,ty+lsz+R(lsz*.22)+R(3*s),R(13*s),mode,'left');
    ty+=budgetLogo;
  }

  /* Selo */
  if(tog.selo&&data.tag){
    drawSelo(ctx,CTX_,ty+R(18*s),data.tag,mode,s*.85,'left');
    ty+=budgetSelo;
  } else { ty+=R(8*s); }

  /* Régua */
  rule(ctx,ty,CTX_,SPLIT-R(16*s),mode);
  ty+=budgetRule;

  /* Headline */
  var hf=fitFont(ctx,data.titulo||'',CTW,3,'Nunito, sans-serif','900',R(42*s),R(20*s));
  while(hf.lines.length>1&&bh(hf.lines,hf.size,1.10)>budgetHead){
    hf=fitFont(ctx,data.titulo||'',CTW,hf.lines.length-1,'Nunito, sans-serif','900',R(42*s),R(20*s));
  }
  if(pr.gradTitle&&mode==='dark'){
    gb(ctx,hf.lines,CTX_+CTW/2,ty,hf.size,1.10,hf.font,CTX_,CTX_+CTW);
  } else {
    tb(ctx,hf.lines,CTX_,ty,hf.size,1.10,'left',tc(mode,1.0),hf.font);
  }
  ty+=budgetHead;

  /* Desc */
  if(tog.desc&&data.descricao){
    var maxDL=budgetDesc>R(H*.18)?3:budgetDesc>R(H*.12)?2:1;
    var df=fitFont(ctx,data.descricao,CTW,maxDL,'Nunito Sans, sans-serif','400',R(19*s),R(12*s));
    while(df.lines.length>1&&bh(df.lines,df.size,1.64)>budgetDesc){
      df.lines=df.lines.slice(0,df.lines.length-1);
    }
    tb(ctx,df.lines,CTX_,ty,df.size,1.64,'left',tc(mode,.58),df.font);
    ty+=budgetDesc;
  }

  /* CTA */
  if(tog.cta&&data.cta){
    var cf=fitFont(ctx,data.cta,CTW,2,'Nunito, sans-serif','700',R(18*s),R(11*s));
    if(bh(cf.lines,cf.size,1.38)<=budgetCTA){
      tb(ctx,cf.lines,CTX_,ty,cf.size,1.38,'left',tc(mode,.72),cf.font);
    }
  }

  /* ── QR — coluna direita, centrado verticalmente ── */
  if(tog.qr){
    var qCW=W-SPLIT-MX;
    var qrMax=R(Math.min(qCW*.80,(H-PV*2)*.80));
    var qPad=R(qrMax*.072),qTot=qrMax+qPad*2;
    var qrY=R((H-qTot)/2);
    await drawQR(ctx,CQX,qrY,data.url,qrMax,mode);
  }

  /* Footer */
  if(pr.barFoot){ colorBar(ctx,W,H-R(7*s),R(7*s)); }
  if(preset==='minimo'&&pr.accent){ colorBar(ctx,W,H-R(4*s),R(3*s)); }
  if(tog.rodape&&data.rodape){
    ctx.save(); ctx.textAlign='center'; ctx.font='600 '+R(13*s)+'px Nunito, sans-serif';
    ctx.fillStyle=tc(mode,.33); ctx.fillText(String(data.rodape).slice(0,80),W/2,H-R(20*s)); ctx.restore();
  }
}

/* ══════════════════════════════════════════════════════
   SQUARE (1080×1080)
   Layout em 3 bandas + coluna para QR na banda do meio
   ══════════════════════════════════════════════════════ */
async function renderSquare(ctx,W,H,data,s,mode,preset,tog){
  var pr=PRESETS[preset];
  var bgV=mode==='dark'?pr.bgV:'light';
  if(tog.orbs) drawOrbs(ctx,W,H,bgV,pr.orbSc);
  if(pr.noise>0) noise(ctx,W,H,pr.noise);

  var MX=R(78*s), CW=W-MX*2, CX=W/2;
  var topoH=R(H*.19), meioH=R(H*.50), baixoH=H-topoH-meioH;

  /* ── TOPO: brand ── */
  if(tog.logo){
    var lsz=R(50*s), lCY=topoH*.56;
    drawLogo(ctx,CX,R(lCY+lsz*.38),lsz,ST.logo,'center');
    drawTagline(ctx,CX,R(lCY+lsz*.38+lsz*.22+R(4*s)),R(15*s),mode,'center');
  }
  if(tog.selo&&data.tag){
    drawSelo(ctx,CX,topoH-R(12*s),data.tag,mode,s*.88,'center');
  }
  rule(ctx,topoH,MX,W-MX,mode);

  /* ── MEIO: headline (esq) + QR (dir) ── */
  var midY0=topoH+R(22*s);
  var MSPLIT=R(W*.50);
  var mTW=MSPLIT-MX-R(14*s);

  /* Headline coluna esquerda */
  var hf=fitFont(ctx,data.titulo||'',mTW,3,'Nunito, sans-serif','900',R(52*s),R(24*s));
  var hAvail=meioH-R(44*s);
  while(hf.lines.length>1&&bh(hf.lines,hf.size,1.10)>hAvail){
    hf=fitFont(ctx,data.titulo||'',mTW,hf.lines.length-1,'Nunito, sans-serif','900',R(52*s),R(24*s));
  }
  if(pr.gradTitle&&mode==='dark'){
    gb(ctx,hf.lines,MX+mTW/2,midY0,hf.size,1.10,hf.font,MX,MX+mTW);
  } else {
    tb(ctx,hf.lines,MX,midY0,hf.size,1.10,'left',tc(mode,1.0),hf.font);
  }

  /* QR coluna direita */
  if(tog.qr){
    var qCW2=W-MSPLIT-MX;
    var qrS=R(Math.min(meioH*.80,qCW2*.82));
    var qPad2=R(qrS*.072),qTot2=qrS+qPad2*2;
    var qrCX2=MSPLIT+qCW2/2;
    var qrY2=R(topoH+(meioH-qTot2)/2);
    await drawQR(ctx,qrCX2,qrY2,data.url,qrS,mode);
  }

  /* Divisor baixo */
  rule(ctx,topoH+meioH,MX,W-MX,mode);

  /* ── BAIXO: desc + CTA + rodapé ── */
  var baixoY0=topoH+meioH+R(18*s);
  var baixoAvail=baixoH-R(48*s);

  if(tog.desc&&data.descricao){
    var df2=fitFont(ctx,data.descricao,CW,2,'Nunito Sans, sans-serif','400',R(21*s),R(14*s));
    while(df2.lines.length>1&&bh(df2.lines,df2.size,1.62)>baixoAvail-R(44*s)){
      df2.lines=df2.lines.slice(0,df2.lines.length-1);
    }
    tb(ctx,df2.lines,CX,baixoY0,df2.size,1.62,'center',tc(mode,.58),df2.font);
    baixoY0+=df2.lines.length*R(df2.size*1.62)+R(10*s);
  }

  if(tog.cta&&data.cta){
    var cf2=fitFont(ctx,data.cta,CW-R(40*s),2,'Nunito, sans-serif','700',R(21*s),R(13*s));
    if(baixoY0+bh(cf2.lines,cf2.size,1.38)<=H-R(48*s)){
      tb(ctx,cf2.lines,CX,baixoY0,cf2.size,1.38,'center',tc(mode,.72),cf2.font);
    }
  }

  if(pr.barFoot){ colorBar(ctx,W,H-R(7*s),R(7*s)); }
  if(preset==='minimo'&&pr.accent){ colorBar(ctx,W,H-R(4*s),R(3*s)); }
  if(tog.rodape&&data.rodape){
    ctx.save(); ctx.textAlign='center'; ctx.font='600 '+R(15*s)+'px Nunito, sans-serif';
    ctx.fillStyle=tc(mode,.34); ctx.fillText(String(data.rodape).slice(0,64),CX,H-R(26*s)); ctx.restore();
  }
}

/* ══════════════════════════════════════════════════════
   DISPATCHER
   ══════════════════════════════════════════════════════ */
function render(){
  var canvas=D.canvas; if(!canvas) return Promise.resolve();
  var ctx=canvas.getContext('2d');
  var fmt=FORMATS[ST.fmt]||FORMATS.instagram;
  var W=fmt.w, H=fmt.h;
  canvas.width=W; canvas.height=H; ctx.clearRect(0,0,W,H);
  var mode=ST.mode, preset=ST.preset, tog=ST.tog, data=gd(), s=W/1080;
  var pr=PRESETS[preset];
  drawBg(ctx,W,H,mode==='dark'?pr.bgV:'light');
  var p;
  switch(fmt.ftype){
    case 'landscape': p=renderLandscape(ctx,W,H,data,s,mode,preset,tog); break;
    case 'square':    p=renderSquare(ctx,W,H,data,s,mode,preset,tog);    break;
    default:          p=renderPortrait(ctx,W,H,data,s,mode,preset,tog);  break;
  }
  return (p||Promise.resolve()).then(function(){ return canvas; });
}
