/* أدوات النسخة التجريبية */
(function(){
var ACC=[['المدير','mudeer'],['موظف المكتب','sara'],['فني','ali'],['فني','hassan'],['فني','mustafa']];
function strip(){if(document.getElementById('demoBar'))return;var b=document.createElement('div');b.id='demoBar';b.innerHTML='<button type="button" id="demoTg">تجريبي</button><button type="button" id="demoReset">إعادة البيانات</button>';b.querySelector('#demoTg').onclick=function(){b.classList.toggle('open')};document.body.appendChild(b);
 document.getElementById('demoReset').onclick=function(){ask({title:'إعادة البيانات التجريبية',text:'ترجع كل البيانات للحالة الأولى على هذا الجهاز.',tone:'warn',icon:'alert',ok:'إعادة'}).then(function(r){if(!r)return;localStorage.removeItem('sada_demo');location.reload()})}}
var _rl=renderLogin;renderLogin=function(){_rl.apply(this,arguments);var box=document.querySelector('#lgF');if(!box||document.getElementById('demoAcc'))return;
 var d=document.createElement('div');d.id='demoAcc';d.innerHTML='<b>حسابات التجربة</b><small>كلمة المرور لكل الحسابات: 123456</small><div>'+ACC.map(function(a){return '<button type="button" data-du="'+a[1]+'"><span>'+a[0]+'</span><i dir="ltr">'+a[1]+'</i></button>'}).join('')+'</div>';
 box.parentNode.insertBefore(d,box.nextSibling);d.addEventListener('click',function(e){var x=e.target.closest('[data-du]');if(!x)return;var u=document.querySelector('#lgU'),p=document.querySelector('#lgP');if(u)u.value=x.dataset.du;if(p)p.value='123456';var f=document.querySelector('#lgF');if(f&&f.requestSubmit)f.requestSubmit();})};
document.addEventListener('DOMContentLoaded',strip);setTimeout(strip,300);
})();
