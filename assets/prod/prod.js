(function(){function s(n,i){if(window.gtag)gtag('event',n,{item_id:i,page_path:location.pathname})}
var L=document.querySelectorAll('[data-pd]');if(!L.length)return;
if(window.IntersectionObserver){var o=new IntersectionObserver(function(E){E.forEach(function(e){if(e.isIntersecting){o.unobserve(e.target);s('product_view',e.target.dataset.pd)}})},{threshold:.5});L.forEach(function(e){if(e.classList.contains('pd-s'))o.observe(e)})}
L.forEach(function(e){e.addEventListener('click',function(v){if(v.target.closest('a'))s('product_click',e.dataset.pd)})})})();
