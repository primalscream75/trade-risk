'use strict';
const ThemeCore={list(value){return [...new Set(String(value||'').split(/[、,，]/).map(x=>x.trim().normalize('NFKC')).filter(Boolean))];},join(value){return this.list(value).join('、');}};
if(typeof module!=='undefined')module.exports=ThemeCore;
