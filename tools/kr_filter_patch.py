#!/usr/bin/env python3
"""Фильтр по видам работ: у «Установлен кронштейн» — подфильтр 1-рожковый / 2-рожковый (90° и 180° вместе)."""
import sys
FILES = ['redaktor.html', 'montazh.html', 'prosmotr.html', 'uchastki.html']
for F in FILES:
    s = open(F, encoding='utf-8').read()
    if 'data-kr=' in s:
        print(F, 'already'); continue
    def rep(o, n):
        global s
        assert s.count(o) == 1, (F, o[:70], s.count(o))
        s = s.replace(o, n)
    rep("const wsel=()=>[...document.querySelectorAll('#wf input:checked')].map(x=>+x.dataset.f);",
        "const wkr=()=>new Set([...document.querySelectorAll('#wf input[data-kr]:checked')].map(x=>x.dataset.kr)),krOk=p=>{const S=wkr();return !S.size||(+p.kr>0&&S.has(+p.kr==2?'2':'1'))};\n"
        "const wsel=()=>{const a=[...document.querySelectorAll('#wf input[data-f]:checked')].map(x=>+x.dataset.f);if(wkr().size&&!a.includes(12))a.push(12);return a};")
    rep("r=ks.map(k=>{const v=wd(p,k);", "r=ks.map(k=>{const v=wd(p,k);if(k==12&&!krOk(p))return false;")
    # подфильтр после чипа кронштейна
    i = s.find("$('wf').innerHTML="); j = s.find("\n", i)
    s = s[:j] + "\n{const c12=document.querySelector('#wf input[data-f=\"12\"]');if(c12){const sp=document.createElement('span');sp.className='wfsub';sp.innerHTML='<label class=\"wfc wfk\" title=\"Только опоры с 1-рожковым кронштейном\"><input type=checkbox data-kr=\"1\"> 1-рожковый</label><label class=\"wfc wfk\" title=\"Только опоры с 2-рожковым кронштейном (90° и 180°)\"><input type=checkbox data-kr=\"2\"> 2-рожковый</label>';c12.parentNode.after(sp)}}" + s[j:]
    rep("document.querySelectorAll('#wf input').forEach(c=>{const k=+c.dataset.f,M=B.filter(p=>{",
        "document.querySelectorAll('#wf input[data-kr]').forEach(c=>{const two=c.dataset.kr=='2',M=B.filter(p=>{if(!(+p.kr>0)||(+p.kr==2)!=two)return false;const v=wd(p,12);return(f||t)?(want?inr(v):!inr(v)):(!!v)==want});let i=c.parentNode.querySelector('i');if(!i){i=document.createElement('i');c.parentNode.appendChild(i)}i.textContent=M.length;i.title=(two?'2-рожковых':'1-рожковых')+' кронштейнов: '+M.length});\n"
        " document.querySelectorAll('#wf input[data-f]').forEach(c=>{const k=+c.dataset.f,M=B.filter(p=>{")
    rep("(s.map(Number).includes(6)?'<small>светильников '",
        "(s.map(Number).includes(12)?(()=>{const K=V.filter(p=>!p.x&&!isG(p)&&!p.pp&&+p.kr>0);return '<small>кронштейнов: 1-рожковых '+K.filter(p=>+p.kr!=2).length+' · 2-рожковых '+K.filter(p=>+p.kr==2).length+'</small>'})():'')+(s.map(Number).includes(6)?'<small>светильников '")
    s = s.replace("</style>", ".wfsub{display:flex;gap:6px;flex-basis:100%;flex-wrap:wrap;padding-left:22px;margin:-2px 0 2px}.wfsub .wfc{font-size:.93em}</style>", 1)
    open(F, 'w', encoding='utf-8').write(s)
    print(F, 'ok')
