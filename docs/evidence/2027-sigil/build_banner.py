from pathlib import Path
import math, datetime, base64, json, sys, html, random
ROOT=Path(__file__).resolve().parent
W,H=2560,1440
DATES=[(2,6,'16:00','Annular solar','sun'),(2,20,'23:13','Penumbral lunar','moon'),(7,18,'16:03','Penumbral lunar','moon'),(8,2,'10:07','Total solar','total'),(8,17,'07:14','Penumbral lunar','moon')]
phrase='I BREATHE IN CLARITY · I CREATE WITH PURPOSE · I WELCOME ABUNDANCE'
GLYPHS={
'I':'M2 20 L12 2 22 20 M12 2 V26 M8 22 L16 22 M12 30 v1',
'BREATHE':'M2 7 Q15 -4 24 7 Q12 8 2 16 Q15 28 24 16 Q12 14 2 7 M13 3 V26',
'IN':'M1 5 L12 15 23 5 M1 25 L12 15 23 25 M12 0 V30',
'CLARITY':'M12 1 L23 15 12 29 1 15 Z M12 7 L12 23 M7 15 H17',
'CREATE':'M3 26 V2 L22 14 3 26 M3 2 L12 17 22 2 M12 17 V30',
'WITH':'M2 3 L22 27 M22 3 L2 27 M12 1 V29 M2 15 H22',
'PURPOSE':'M2 25 L12 2 22 25 12 20 Z M12 2 V30 M7 15 H17',
'WELCOME':'M1 4 Q12 23 23 4 M1 26 Q12 7 23 26 M12 0 V30',
'ABUNDANCE':'M12 1 L23 9 23 21 12 29 1 21 1 9 Z M12 1 L12 29 M1 9 L23 21 M23 9 L1 21',
}
def coord(cx,cy,r,theta):
 a=math.radians(theta);return cx+r*math.sin(a),cy-r*math.cos(a)
def txt(x,y,s,size=32,color='#d5be83',font='Inter',weight=400,anchor='middle',letter=0,op=1):
 return f'<text x="{x}" y="{y}" fill="{color}" fill-opacity="{op}" font-family="{font}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}" letter-spacing="{letter}">{html.escape(s)}</text>'
def circ(x,y,r,fill='none',stroke='none',sw=1,op=1):
 return f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r:.3f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" opacity="{op}"/>'
def line(a,b,stroke,width=1,op=1):
 return f'<path d="M{a[0]:.3f},{a[1]:.3f} L{b[0]:.3f},{b[1]:.3f}" stroke="{stroke}" stroke-width="{width}" opacity="{op}" fill="none"/>'
def glyphline(cx,y,scale=1,opacity=.85):
 tokens=phrase.split(); widths=[20 if w=='·' else 33 for w in tokens]; x=cx-sum(widths)*scale/2;s=[]
 for w,d in zip(tokens,widths):
  if w=='·':s.append(circ(x+9*scale,y+15*scale,2.2*scale,'#b58a48',op=opacity))
  else:
   p=GLYPHS[w];s.append(f'<g transform="translate({x:.2f},{y:.2f}) scale({scale})" opacity="{opacity}"><path d="{p}" fill="none" stroke="#04030b" stroke-width="2.9" transform="translate(0,1.5)" stroke-linecap="round" stroke-linejoin="round"/><path d="{p}" fill="none" stroke="#d6b879" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></g>')
  x+=d*scale
 return ''.join(s)
def dial(cx,cy,r,labels=True):
 s=[circ(cx,cy,r*1.045,'url(#dial)','url(#gold)',1.2),circ(cx,cy,r,'none','#b69255',1.8),circ(cx,cy,r*.865,'none','#80633c',.8),circ(cx,cy,r*.6,'none','#9a774b',.5,.6)]
 for j in range(365):
  z=360*j/365;major=(j%5==0);s.append(line(coord(cx,cy,r*(.93 if major else .967),z),coord(cx,cy,r*.99,z),'#d6b779',.9 if major else .55,.65 if major else .3))
 months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']
 for m,name in enumerate(months,1):
  j=(datetime.date(2027,m,1)-datetime.date(2027,1,1)).days;c=360*j/365
  s.append(line(coord(cx,cy,r*.85,c),coord(cx,cy,r,c),'#d8c397',1.4,.95))
  if labels:
   x,y=coord(cx,cy,r*.65,c+14.5);s.append(txt(x,y+3,name,10,'#ddcba1',weight=600,letter=1))
 s.append(txt(cx,cy-4,'2027',r*.18,'#f4e5c4','Cormorant Garamond',700))
 s.append(txt(cx,cy+17,'ECLIPSES',r*.085,'#a99165',weight=600,letter=2))
 radii=[1.01,.82,.98,1.04,.82]
 out=[]
 for (m,d,ut,event,kind),rr in zip(DATES,radii):
  t=datetime.date(2027,m,d);n=(t-datetime.date(2027,1,1)).days;angle=360*n/365
  x,y=coord(cx,cy,r*rr,angle);p=coord(cx,cy,r,angle)
  s.append(line(p,(x,y),'#ead7ae',1.5,.9))
  s.append(circ(*p,2.2,'#e8c076'))
  if kind=='sun':
   s.append(circ(x,y,12.7,'url(#solarGlow)',op=.9));s.append(circ(x,y,8.5,'url(#sunGem)','#f6da8f',1.3))
   for q in range(8):
    a=coord(x,y,8.2,q*45);b=coord(x,y,2.8,q*45+22.5);s.append(line(a,b,'#fff8d4',.7,.9))
  elif kind=='total':
   s.append(circ(x,y,14,'url(#solarGlow)',op=.85));s.append(circ(x,y,9,'#10101d','#f5d17f',1.5));s.append(circ(x,y,7.2,'url(#darkGem)'))
  else:
   s.append(circ(x,y,8.2,'url(#pearl)','#eedfc5',.9))
   if m!=7:s.append(circ(x+2.45,y+1.2,5.4,'#19243b',op=.08 if m==8 else .14))
  out.append(dict(date=t.isoformat(),greatest_ut=ut,event=event,day_of_year=n+1,calendar_angle_deg=angle,x=round(x,3),y=round(y,3),radial_factor=rr))
 return ''.join(s),out
def make(logo):
 data=base64.b64encode(logo.read_bytes()).decode()
 imgmime='image/png' if logo.suffix.lower()=='.png' else 'image/jpeg'
 g=[]
 g.append(f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs>
<radialGradient id="bg"><stop offset="0" stop-color="#20143b"/><stop offset=".60" stop-color="#100c21"/><stop offset="1" stop-color="#060610"/></radialGradient>
<radialGradient id="dial"><stop stop-color="#1c1832"/><stop offset=".9" stop-color="#0e1021"/><stop offset="1" stop-color="#171125"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6f522c"/><stop offset=".35" stop-color="#f4dba6"/><stop offset=".55" stop-color="#957038"/><stop offset=".8" stop-color="#f3cd80"/><stop offset="1" stop-color="#77562e"/></linearGradient>
<radialGradient id="solarGlow"><stop stop-color="#fff5d6"/><stop offset=".5" stop-color="#dcaa42"/><stop offset="1" stop-color="#b77c24" stop-opacity="0"/></radialGradient>
<radialGradient id="sunGem" cx=".3" cy=".22"><stop stop-color="#fffee8"/><stop offset=".36" stop-color="#f7d58c"/><stop offset="1" stop-color="#6c4b25"/></radialGradient>
<radialGradient id="darkGem" cx=".34" cy=".2"><stop stop-color="#9891ac"/><stop offset=".35" stop-color="#343047"/><stop offset="1" stop-color="#080910"/></radialGradient>
<radialGradient id="pearl" cx=".29" cy=".23"><stop stop-color="#fffdf4"/><stop offset=".5" stop-color="#d8d8e5"/><stop offset=".74" stop-color="#a4abbc"/><stop offset="1" stop-color="#56536f"/></radialGradient>
<clipPath id="avatarClip"><circle cx="790" cy="720" r="178"/></clipPath>
</defs><rect width="2560" height="1440" fill="url(#bg)"/>''')
 # Large cymatics-inspired contours, mathematically generated (not an experimental mode).
 for cx,cy in [(0,720),(2560,720)]:
  for k in range(8,35):
   rad=k*28;points=[]
   for i in range(361):
    a=2*math.pi*i/360;r=rad*(1+.052*math.cos(8*a)+.022*math.cos(4*a+.45))
    points.append(f'{cx+r*math.cos(a):.2f},{cy+r*math.sin(a):.2f}')
   g.append(f'<path d="M{" L".join(points)} Z" fill="none" stroke="#8b6baf" stroke-width="{1.4 if k%4==0 else .7}" opacity="{.16 if k%4==0 else .08}"/>')
 # Contained decorative starfield: no stock image or unrelated symbols.
 rng=random.Random(2027)
 for _ in range(460):
  x,y=rng.uniform(0,W),rng.uniform(0,H);r=rng.uniform(.4,1.4)
  if 490<x<2070 and 495<y<945:continue
  g.append(circ(x,y,r,'#d5b67b',op=rng.uniform(.1,.32)))
 # Engraving bands outside the mobile crop; center safe-area inscription is separately legible.
 for y in [270,1150]:
  g.append(line((72,y-18),(2488,y-18),'url(#gold)',1,.5));g.append(line((72,y+78),(2488,y+78),'url(#gold)',1,.5))
  for x in [425,1280,2135]:g.append(glyphline(x,y,1.25,.48))
 g.append(txt(1280,205,'I BREATHE IN CLARITY  ·  I CREATE WITH PURPOSE  ·  I WELCOME ABUNDANCE',22,'#af9264','Cormorant Garamond',700,letter=4,op=.7))
 g.append(txt(1280,1270,'I BREATHE IN CLARITY  ·  I CREATE WITH PURPOSE  ·  I WELCOME ABUNDANCE',22,'#af9264','Cormorant Garamond',700,letter=4,op=.7))
 # Central composition in the 1546 x 423 recommended all-device area.
 g.append('<rect x="510" y="510" width="1540" height="420" rx="20" fill="#050610" fill-opacity=".36" stroke="#8c6c43" stroke-opacity=".5" stroke-width="1"/>')
 g.append(circ(790,720,188,'#0b0a18','url(#gold)',2.8));g.append(circ(790,720,182,'none','#a4814f',1))
 g.append(f'<image x="612" y="542" width="356" height="356" xlink:href="data:{imgmime};base64,{data}" clip-path="url(#avatarClip)" preserveAspectRatio="xMidYMid slice"/>')
 # wordmark and engraved line are intentionally exact, not image-generated typography.
 g.append(txt(1016,619,'BINURAL BEATS',51,'#f1dca9','Inter',700,'start',3))
 g.append(txt(1013,690,'Astral Meditation',74,'#f2edf3','Cormorant Garamond',700,'start',.1))
 g.append(line((1018,713),(1676,713),'url(#gold)',1.6,.92))
 g.append(txt(1018,745,'CYMATICS  ·  ASTRAL PORTAL',23,'#b8a2d7','Inter',600,'start',2))
 g.append(txt(1018,798,'I BREATHE IN CLARITY · I CREATE WITH PURPOSE',22,'#e4c995','Inter',600,'start',.35))
 g.append(txt(1018,824,'I WELCOME ABUNDANCE',22,'#e4c995','Inter',600,'start',.5))
 g.append(glyphline(1317,843,1.05,.95))
 d,events=dial(1862,712,142);g.append(d)
 g.append(txt(1862,883,'2 SOLAR · 3 LUNAR',13,'#b89e74','Inter',600,letter=1.1))
 g.append('</svg>')
 (ROOT/'2027_channel_banner.svg').write_text('\n'.join(g))
 (ROOT/'2027_eclipse_dial.json').write_text(json.dumps({'year':2027,'axis':'January 1 midnight at top, clockwise, civil UTC date, 365 days; marker radii staggered for legibility','calendar_source':'https://eclipse.gsfc.nasa.gov/OH/OH2027.html','events':events,'manifestation':phrase,'light_language':'Original word-based pictographic artistic cipher; no historical or external language claim','glyph_paths':GLYPHS},indent=2))
if __name__=='__main__':make(Path(sys.argv[1]))
