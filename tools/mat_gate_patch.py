import sys
R=[("const o={anc:0,sus:0,cap:0,ct70:0,bond:0,zoi:0,len:0,span:E.length};",
    "const o={anc:0,sus:0,cap:0,ct70:0,bond:0,pen:0,zoi:0,len:0,span:E.length};"),
   ("o.bond++;if(all||wdone(p,6))o.zoi+=3*(+p.kr==2?2:+p.kr==1?1:Math.max(1,+p.sv||1))});",
    "o.bond++;if(all||wdone(p,6)){o.pen++;o.zoi+=3*(+p.kr==2?2:+p.kr==1?1:Math.max(1,+p.sv||1))}});"),
   ("o.bond=sc.length;o.zoi=3*sc.reduce((a,p)=>a+(+p.kr==2?2:1),0)}",
    "o.bond=o.pen=sc.length;o.zoi=3*sc.reduce((a,p)=>a+(+p.kr==2?2:1),0)}"),
   ("o.strap=o.sus*2+o.anc+o.zoi+o.bond+o.ct70;o.nki=o.bolt=o.bond;o.washer=o.grover=2*o.bond;o.pugv=Math.round(o.bond*SIPN.pen*10)/10;o.pierce=o.zoi+o.bond;",
    "/* проколы и арматура СИП — только где протянут СИП; кабель заземления (ПуГВ, НКИ, болт, шайбы) — на каждую опору с установленным светильником */const gnd=all?o.bond:P.filter(p=>!p.x&&wdone(p,6)).length;o.strap=o.sus*2+o.anc+o.zoi+o.pen+o.ct70;o.nki=o.bolt=gnd;o.washer=o.grover=2*gnd;o.pugv=Math.round(gnd*SIPN.pen*10)/10;o.pierce=o.zoi+o.pen;"),
]
for f in sys.argv[1:]:
    s=open(f).read()
    for a,b in R:
        assert s.count(a)==1,(f,a[:50],s.count(a));s=s.replace(a,b)
    open(f,'w').write(s);print(f,'ok')
