"""Карк: плаский ворон у профіль. Малює пози у SVG: python draw.py <тека>"""
import math, sys
K,K2,K3,G,B,W,Y='#141412','#22221f','#2f2f2b','#4b4c43','#8f917f','#ecece2','#dccb0c'
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
P=lambda x,y:f(x)+' '+f(y)

def leaf(x0,y0,x1,y1,w,fill,lit=None,bend=0,tip=.86,line=K,lw=3):
    """пір'їна від (x0,y0) до кінчика (x1,y1); lit — світла верхня половина"""
    dx,dy=x1-x0,y1-y0; L=math.hypot(dx,dy); ux,uy=dx/L,dy/L; nx,ny=uy,-ux      # n: вгору-праворуч
    q=lambda t,s:(x0+ux*L*t+nx*(s+bend*math.sin(math.pi*t)), y0+uy*L*t+ny*(s+bend*math.sin(math.pi*t)))
    a,b,c,d=q(.25,w),q(tip,w),q(tip,-w),q(.25,-w); m1,m2=q(.3,0),q(.75,0)
    o=f'<path d="M{P(x0,y0)}C{P(*a)} {P(*b)} {P(x1,y1)}C{P(*c)} {P(*d)} {P(x0,y0)}Z" fill="{fill}" stroke="{line}" stroke-width="{lw}" stroke-linejoin="round"/>'
    if lit: o+=f'<path d="M{P(x0,y0)}C{P(*q(.25,w*.86))} {P(*q(tip,w*.86))} {P(*q(.985,0))}C{P(*m2)} {P(*m1)} {P(x0,y0)}Z" fill="{lit}"/>'
    return o

BODY='M500 250C480 300 462 346 468 402C482 498 590 562 716 564C772 566 820 560 866 566L960 560C930 486 872 392 796 322C746 276 690 250 664 196Z'
def tail():
    return leaf(820,470,1000,694,30,K)+leaf(830,460,1032,676,30,K,K3)+leaf(840,450,1056,652,28,K,K3)
def body(low=False):
    # low: голова опущена, тому спина переходить у шию нижче
    d=BODY.replace('C746 276 690 250 664 196Z','C742 280 690 264 654 200L630 200Z') if low else BODY
    o=f'<path d="{d}" fill="{K}"/>'
    # світло по спині
    o+=f'<path d="{"M704 258C734 280 766 296 806 332C862 384 908 450 942 518C902 456 856 396 802 345C764 311 732 294 704 258Z" if low else "M680 226C710 264 758 288 806 332C862 384 908 450 942 518C902 456 856 396 802 345C756 302 706 276 680 226Z"}" fill="{B}"/>'
    # короткі мазки на грудях
    for x,y in ((494,372),(532,384),(572,376),(500,424),(540,436),(582,430),(554,476),(592,486),(630,498)): o+=leaf(x,y,x+17,y+34,6.5,G,None,bend=-3,lw=0)
    return o
def wing():
    o=''
    # махові: знизу вгору, кожна наступна лягає на попередню
    for a in ((636,398,742,540),(652,384,808,566),(672,372,872,584),(694,360,932,600),(716,350,986,616)): o+=leaf(*a,31,K2,K3,bend=6)
    # великі покривні
    for a in ((616,372,686,478),(628,356,738,500),(646,342,788,512),(668,332,834,516),(694,326,874,512)): o+=leaf(*a,27,K3,G,bend=5)
    # плече
    for a in ((606,344,648,424),(614,326,692,436),(630,314,736,440),(652,308,776,434)): o+=leaf(*a,23,G,B,bend=4)
    o+=f'<path d="M592 350C588 300 626 274 672 282C710 290 744 318 764 352C730 340 690 334 660 346C634 356 616 372 612 394C600 384 594 368 592 350Z" fill="{K2}"/>'
    o+=f'<path d="M604 332C610 302 638 288 670 294C698 300 722 316 738 334C706 318 672 312 644 318C626 322 612 326 604 332Z" fill="{G}"/>'
    return o
def head(rot=0,gape=0,eye='mad',dx=0,dy=0,hold=''):
    o=''
    # шия й череп
    o+=f'<path d="M480 156C490 120 524 96 568 97C622 99 656 136 668 190C670 206 668 222 662 238C652 312 596 344 530 330C496 320 486 292 494 262C484 252 477 238 474 222Z" fill="{K}"/>'
    # горлові пір'їни
    for a in ((506,232,467,286),(508,250,462,318),(520,262,470,350)): o+=leaf(*a,13,K,None,lw=0)
    for a in ((503,256,478,300),(515,270,486,328),(531,276,508,340),(549,276,534,338)): o+=leaf(*a,5.5,G,None,lw=0)
    # блиск на тім'ї й потилиці
    o+=f'<path d="M552 107C600 102 640 130 655 180C659 194 662 206 664 216C654 206 647 194 642 180C628 138 598 114 552 107Z" fill="{B}"/>'
    # дзьоб
    low=f'<path d="M366 234C404 228 440 224 482 222C490 236 484 250 470 254C432 258 394 250 366 234Z" fill="{K3}" stroke="{K}" stroke-width="4" stroke-linejoin="round"/><path d="M392 243C420 249 446 250 470 246C446 241 420 240 392 243Z" fill="{B}"/>'
    up=f'<path d="M484 152C440 150 390 174 352 224C347 231 350 237 358 235C398 224 440 220 486 220Z" fill="{K}" stroke="{K}" stroke-width="4" stroke-linejoin="round"/><path d="M486 158C442 158 400 180 366 220C396 200 432 190 486 196Z" fill="{B}"/><path d="M460 166C434 168 410 179 390 197C412 185 434 179 456 177Z" fill="{W}"/>'
    bris=''.join(leaf(*a,7,K,None,lw=0) for a in ((508,158,446,170),(510,172,436,187),(510,186,444,202)))+leaf(500,171,452,184,3,G,None,lw=0)
    if gape:
        u,d=math.radians(gape*.45),math.radians(-gape*.55)
        rt=lambda x,y,a:(480+(x-480)*math.cos(a)-(y-221)*math.sin(a),221+(x-480)*math.sin(a)+(y-221)*math.cos(a))
        o+=f'<path d="M490 200L{P(*rt(400,221,u))}Q{P(*rt(452,225,0))} {P(*rt(400,232,d))}L490 250Z" fill="{G}"/>'
        a=rt(412,222,d*.45); o+='' if gape<20 else f'<path d="M486 220C462 {f(222+gape*.1)} 440 {f(a[1]-8)} {P(*a)}C442 {f(a[1]+6)} 466 {f(236+gape*.1)} 488 240Z" fill="{W}"/>'
    o+=f'<g transform="rotate({f(-gape*.55)} 480 221)">{low}</g>{hold}<g transform="rotate({f(gape*.45)} 480 221)">{up}{bris}</g>'
    # око
    if eye=='shut': o+=f'<path d="M524 180C534 194 556 196 570 182" fill="none" stroke="{Y}" stroke-width="6" stroke-linecap="round"/>'
    else:
        o+=f'<circle cx="546" cy="176" r="19" fill="{Y}"/><circle cx="542" cy="177" r="9.5" fill="#0b0b0a"/><circle cx="538" cy="172" r="3.2" fill="{W}"/><path d="M510 166C528 158 556 154 584 160L578 142L512 146Z" fill="{K}" transform="rotate(-9 546 160) translate(0 7)"/><path d="M516 156C538 144 564 141 586 149C564 148 540 151 518 162Z" fill="{B}" transform="rotate(-9 546 160) translate(0 6)"/>'
    return f'<g transform="translate({dx} {dy}) rotate({rot} 590 250)">{o}</g>'
def bar(x0=-3000,x1=3000):
    return f'<path d="M{x0} 598H{x1}V622H{x0}Z" fill="{K3}"/><path d="M{x0} 598H{x1}V604H{x0}Z" fill="{B}"/>'
def thighs():
    return ''.join(f'<path d="M{x-34} 536C{x-30} 566 {x-20} 582 {x-9} 592H{x+11}C{x+22} 580 {x+30} 562 {x+34} 536Z" fill="{K}"/>' for x in (676,752))
def legs():
    o=''
    for x in (676,752):
        for d,h in ((-19,634),(1,640),(21,634)):
            o+=f'<path d="M{x+d-9} 596C{x+d-10} 588 {x+d+8} 588 {x+d+8} 596C{x+d+10} 610 {x+d+8} 620 {x+d+3} 627L{x+d-3} {h}L{x+d-7} 625C{x+d-11} 616 {x+d-11} 606 {x+d-9} 596Z" fill="{G}" stroke="{K}" stroke-width="3" stroke-linejoin="round"/><path d="M{x+d-5} 597C{x+d-6} 606 {x+d-6} 612 {x+d-4} 619" fill="none" stroke="{B}" stroke-width="3" stroke-linecap="round"/>'
    return o
def plate(cx,cy,r=82):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{K}"/><circle cx="{cx}" cy="{cy}" r="{r-13}" fill="none" stroke="{B}" stroke-width="5"/><circle cx="{cx}" cy="{cy}" r="14" fill="{Y}"/><path d="M{cx-24} {cy-51}H{cx-5}V{cy-40}H{cx-22}V{cy-29}H{cx-3}M{cx+24} {cy-51}H{cx+6}V{cy-40}H{cx+23}V{cy-29}H{cx+5}" fill="none" stroke="{W}" stroke-width="6"/><path d="M{cx-22} {cy+40}H{cx+22}" stroke="{W}" stroke-width="6"/>'

def crow(p):
    h={'watch':dict(),'caw':dict(rot=12,gape=46,dx=-6,dy=-4),'record':dict(rot=5,gape=9,hold=plate(398,312)),'sleep':dict(rot=-15,eye='shut',dx=0,dy=16)}[p]
    return tail()+thighs()+body(p=='sleep')+head(**h)+wing()+bar()+legs()
FULL=(300,60,800,664); HEAD=(318,62,420,350)
VIEW={**{p:FULL for p in ('watch','caw','record','sleep')},**{p+'-head':HEAD for p in ('watch','caw','record','sleep')},'record-head':(296,70,420,350)}
if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else '.'
    for p,v in VIEW.items():
        s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="%d %d %d %d">%s</svg>'%(*v,crow(p.split('-')[0]))
        open(f'{out}/{p}.svg','w',encoding='utf-8',newline='\n').write(s); print(p,round(len(s)/1024,1),'KB')
