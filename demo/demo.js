/* أدوات النسخة التجريبية */
(function(){
var ACC=[['المدير','mudeer'],['موظف المكتب','sara'],['فني','ali'],['فني','hassan'],['فني','mustafa']];
function strip(){if(document.getElementById('demoBar'))return;var b=document.createElement('div');b.id='demoBar';b.innerHTML='<button type="button" id="demoTg">تجريبي</button><button type="button" id="demoReset">إعادة البيانات</button>';b.querySelector('#demoTg').onclick=function(){b.classList.toggle('open')};document.body.appendChild(b);
 document.getElementById('demoReset').onclick=function(){ask({title:'إعادة البيانات التجريبية',text:'ترجع كل البيانات للحالة الأولى على هذا الجهاز.',tone:'warn',icon:'alert',ok:'إعادة'}).then(function(r){if(!r)return;localStorage.removeItem('sada_demo');location.reload()})}}
var _rl=renderLogin;renderLogin=function(){_rl.apply(this,arguments);var box=document.querySelector('#lgF');if(!box||document.getElementById('demoAcc'))return;
 var d=document.createElement('div');d.id='demoAcc';d.innerHTML='<b>حسابات التجربة</b><small>كلمة المرور لكل الحسابات: 123456</small><div>'+ACC.map(function(a){return '<button type="button" data-du="'+a[1]+'"><span>'+a[0]+'</span><i dir="ltr">'+a[1]+'</i></button>'}).join('')+'</div>';
 box.parentNode.insertBefore(d,box.nextSibling);d.addEventListener('click',function(e){var x=e.target.closest('[data-du]');if(!x)return;var u=document.querySelector('#lgU'),p=document.querySelector('#lgP');if(u)u.value=x.dataset.du;if(p)p.value='123456';var f=document.querySelector('#lgF');if(f&&f.requestSubmit)f.requestSubmit();})};
document.addEventListener('DOMContentLoaded',strip);setTimeout(strip,300);
/* محاكاة تحرك الفنيين على الخريطة: كل فني بالدوام يتحرك بالسماوة ويسجل موقعه كل 20 ثانية */
var SIM={},BASE=[[31.3172,45.2826],[31.3035,45.2932],[31.3121,45.2695],[31.2968,45.2781],[31.3245,45.2985]];
function simTick(){try{if(typeof ME==='undefined'||!ME||ME.role==='tech'||typeof dutyTechs!=='function'||typeof FS==='undefined'||!FS)return;var now=Date.now(),day=dayKey(now);
 dutyTechs().forEach(function(u,i){var p=SIM[u.id];if(!p){var b=BASE[i%BASE.length];p=SIM[u.id]={lat:b[0],lng:b[1],h:Math.random()*6.28};var pr=(DB.presence[u.id]||{}).loc;if(pr&&dayKey(pr.at)===day){p.lat=pr.lat;p.lng=pr.lng;}}
  p.h+=(Math.random()-.5)*.9;var st=.0012+Math.random()*.0015;p.lat+=Math.cos(p.h)*st;p.lng+=Math.sin(p.h)*st;
  var loc={lat:+p.lat.toFixed(6),lng:+p.lng.toFixed(6),at:now,out:false};DB.presence[u.id]=Object.assign({},DB.presence[u.id]||{},{at:now,st:'on',loc:loc});
  FS.doc('presence/'+u.id).set({at:now,st:'on',loc:loc},{merge:true});FS.doc('trk/'+u.id+'_'+now).set({tid:u.id,at:now,day:day,lat:loc.lat,lng:loc.lng,acc:12,src:'auto'});});
 if(typeof PG!=='undefined'&&PG==='dash'&&typeof teamMapMount==='function')teamMapMount();}catch(e){console.warn('sim',e)}}
setTimeout(simTick,2500);setInterval(simTick,20000);
})();
