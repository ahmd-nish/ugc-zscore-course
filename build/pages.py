"""Writes index.html, si/index.html, ta/index.html, 404.html, sitemap.xml and robots.txt into public/. Run: python build/pages.py"""
import sys,json,os,html,re; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); sys.path.insert(0,'build'); sys.stdout.reconfigure(encoding='utf-8')
from words import W,DIST,CODES,SUB
from names import NAMES
from videos import VIDEOS
for l,n in NAMES.items(): open(f'public/data/names-{l}.json','w',encoding='utf-8',newline='\n').write(json.dumps(n,ensure_ascii=False,separators=(',',':')))
E_DIST=['Colombo','Gampaha','Kalutara','Matale','Kandy','Nuwara Eliya','Galle','Matara','Hambantota','Jaffna','Kilinochchi','Mannar','Mullaitivu','Vavuniya','Trincomalee','Batticaloa','Ampara','Puttalam','Kurunegala','Anuradhapura','Polonnaruwa','Badulla','Monaragala','Kegalle','Ratnapura']
BASE='https://ugc-zscore-course.netlify.app'; PATH={'en':'/','si':'/si/','ta':'/ta/'}
SHEET='https://script.google.com/macros/s/AKfycby25RCGSpFfdR2jmDOiOnAABRUpu5yaVy8XdCTTVWLdIH4jo1mNIsuKdDtWImvztOat/exec'   # the Google Apps Script web app URL from build/sheet.gs. Empty: searches are not saved, and the page does not say it saves them
import hashlib,glob; V=hashlib.md5(b''.join(open(f'public/assets/{f}','rb').read() for f in ('app.js','style.css'))).hexdigest()[:8]   # new code, new address: the assets are cached for a year
DV=hashlib.md5(b''.join(open(f,'rb').read() for f in sorted(glob.glob('public/data/*.json')))).hexdigest()[:8]   # new data, new address, so phones never keep an old file
HBS={l:f'https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_{n}.pdf' for l,n in(('en','english'),('si','sinhala'),('ta','tamil'))}
COS={l:f'https://www.ugc.ac.lk/downloads/admissions/cutoff_2026/COP_2025_2026-{n}_Final.pdf' for l,n in(('en','ENGLISH'),('si','SINHALA'),('ta','ENGLISH'))}   # UGC has no Tamil cut-off sheet
GUIDE='/guide/aptitude-test-guide.pdf?v='+hashlib.md5(open('public/guide/aptitude-test-guide.pdf','rb').read()).hexdigest()[:8]   # made by website/guide/make_guide.py
CARD={l:hashlib.md5(open(f'public/img/card-{l}.jpg','rb').read()).hexdigest()[:8] for l in W}   # the picture shown when a link is shared, made by share.mjs; new picture, new address, so apps fetch it again
PIC={v['id']:hashlib.md5(open(f'public/img/v/{v["id"]}.webp','rb').read()).hexdigest()[:6] for v in VIDEOS}   # a new cover gets a new address, because phones keep pictures for a week
JSKEYS='you e_z e_znum e_zrange e_zdot e_zdec e_d e_s e_rank e_dmax e_imax e_order e_sum e_load retry busy go res_line nofind clear g gd empty show hide last enough years year cut nqc notoff t_apt t_rule t_isl t_new t_nqc rk mer_sum mer_0 mer_c mer_you mer_p mer_pa mer_show mer_back mer_k mer_end mer_all_ mer_ask mer_add mer_fix mer_odd mer_src rk_q rk_m rk_o rk_src med eng streams share_text main main_h rest more main_more needs shared t_prac ol common others e_sub e_dup e_pair e_fit e_gr e_f olg of_n notwith c_in c_n arts_no arts_b1 med_s med_t apt apt_p closed closed_p main_no guide v_up v_dn exp vs main_far main_close main_dream main_see sum_0 sum_none why back_msg back_clear vid_btn vid_top vid_also vid_soon vid_more k_yes k_no k_nil'.split()
h=html.escape
def page(l):
    w=W[l]; HB,CO=HBS[l],COS[l]; e=lambda k: h(w[k]); nb=lambda k: re.sub(r'(Z-score\S*)',r'<span class="nb">\1</span>',h(w[k]))   # keep Z-score on one line
    faq=w['faq'] if SHEET else w['faq'][:-1]   # the last question is about saved searches
    priv=f'\n   <p class="priv">{e("privacy")}</p>' if SHEET else ''
    dn=DIST.get(l,E_DIST); slug=[d.lower().replace(' ','-') for d in E_DIST]
    order=sorted(range(25),key=lambda i:E_DIST[i]); opts=''.join(f'<option value="{slug[i]}">{h(dn[i])}</option>' for i in order)
    js={k:w[k] for k in JSKEYS}; js['lang']=l; js['vids']=[{'id':v['id'],'t':v[l],'pic':PIC[v['id']],**({'short':v['short'][l]} if 'short' in v else {}),**{k:v[k] for k in('stream','also','start','first') if k in v}} for v in VIDEOS]; js['data']=DV; js['sheet']=SHEET; js['guide_u']=GUIDE; js['sub']=dict(zip(CODES,SUB[l])); js['dist']={slug[i]:dn[i] for i in range(25)}
    alt=''.join(f'<link rel="alternate" hreflang="{x}" href="{BASE}{PATH[x]}">' for x in PATH)+f'<link rel="alternate" hreflang="x-default" href="{BASE}/">'
    ld=[{'@context':'https://schema.org','@type':'WebApplication','name':w['title'],'url':BASE+PATH[l],'inLanguage':l,'applicationCategory':'EducationalApplication','operatingSystem':'Any','offers':{'@type':'Offer','price':'0','priceCurrency':'LKR'},'publisher':{'@type':'Organization','name':'NerdByte','url':'https://www.youtube.com/@nerdbyteai'}},{'@context':'https://schema.org','@type':'FAQPage','inLanguage':l,'mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in faq]}]
    safe=lambda o: json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    nav=''.join(f'<a href="{PATH[x]}" lang="{x}" hreflang="{x}"'+(' aria-current="page"' if x==l else '')+f'>{W[x]["lang"]}</a>' for x in PATH)
    st=''.join(f'<label class="pick"><input type="radio" name="stream" value="{c}"><span>{h(t).replace("-","&#8288;-&#8288;")}</span></label>' for c,t in zip('BMCAET',w['streams']))
    gr=lambda q,first: f'<option value="">{first}</option>'+''.join(f'<option>{c}</option>' for c in q)
    al=''.join(f'<div class="sg"><select id="a{i}" aria-label="{h(w["subj"].replace("{n}",str(i)))}"><option value="">{e("pick")}</option></select><select id="gr{i}" aria-label="{h(w["subj"].replace("{n}",str(i)))}: {e("grade")}">{gr("ABCSF",e("grade"))}</select></div>' for i in (1,2,3))
    ol=''.join(f'<div><label for="o{c}">{h(t)}</label><select id="o{c}">{gr("ABCSW","-")}</select></div>' for c,t in zip('EMSL',w['ol']))
    nx=''.join(f'<li><strong>{h(a)}</strong> {h(b)}</li>' for a,b in w['nx']); fq=''.join(f'<details><summary>{h(q)}</summary><p>{h(a)}</p></details>' for q,a in faq)
    vd=''.join(f'<li class="vid" id="v-{v["id"]}"'+(f' data-start="{v["start"]}" hidden' if 'start' in v else '')+f'><a class="v" href="https://youtu.be/{v["id"]}" data-v="{v["id"]}" target="_blank" rel="noopener"><img src="/img/v/{v["id"]}.webp?v={PIC[v["id"]]}" width="720" height="405" loading="lazy" alt=""><b>{h(v[l])}</b></a></li>' for v in VIDEOS)
    return f'''<!doctype html>
<html lang="{l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e('title')}</title>
<meta name="description" content="{e('desc')}">
<link rel="canonical" href="{BASE}{PATH[l]}">{alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="NerdByte"><meta property="og:title" content="{e('title')}"><meta property="og:description" content="{e('desc')}"><meta property="og:url" content="{BASE}{PATH[l]}"><meta property="og:image" content="{BASE}/img/card-{l}.jpg?v={CARD[l]}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{e('h1')}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{BASE}/img/card-{l}.jpg?v={CARD[l]}">
<meta name="theme-color" content="#141414">
<link rel="icon" href="/img/icon.png" type="image/png">
<link rel="preconnect" href="https://api.fontshare.com"><link rel="preconnect" href="https://cdn.fontshare.com" crossorigin>
<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=clash-grotesk@700&amp;display=swap"><link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=satoshi@500,700&amp;display=swap">
<link rel="stylesheet" href="/assets/style.css?v={V}">
<script type="application/ld+json">{safe(ld)}</script>
</head>
<body>
<a class="skip" href="#form">{e('skip')}</a>
<header class="top"><a class="brand" href="{PATH[l]}"><img src="/img/nerdbyte.webp" width="42" height="40" alt=""><span>NerdByte<small>{e('brand')}</small></span></a>
<nav class="langs" aria-label="{e('langs')}">{nav}</nav></header>
<main>
<section class="hero">
 <div class="wrap">
  <div class="say"><h1>{nb('h1')}</h1><p>{nb('lead')}</p><a class="vlink" href="#v-jiakltnFf1s"><span>{nb('vid_link')}</span></a></div>
  <form id="form" novalidate autocomplete="off">
   <div id="errors" class="errors" role="alert" tabindex="-1" hidden></div>
   <p class="back" id="back" hidden><span>{e('back_msg')}</span> <button type="button" class="link" id="back-x">{e('back_clear')}</button></p>
   <div class="f big"><label for="z">{e('z')}</label><input id="z" name="z" type="text" inputmode="decimal" maxlength="12" autocomplete="off" aria-describedby="z-h z-e" required><p class="help" id="z-h">{e('z_help')}</p><p class="err" id="z-e" hidden></p></div>
   <div class="f"><label for="d">{e('district')}</label><select id="d" name="d" aria-describedby="d-h d-e" required><option value="">{e('choose')}</option>{opts}</select><p class="help" id="d-h">{e('district_help')}</p><p class="err" id="d-e" hidden></p></div>
   <fieldset class="f" id="s" aria-describedby="s-e"><legend>{e('stream')}</legend><div class="picks">{st}</div><p class="err" id="s-e" hidden></p></fieldset>
   <fieldset class="f" id="a" aria-describedby="a-h a-e" hidden><legend>{e('als')}</legend><p class="help" id="a-h">{e('als_help')}</p>{al}<p class="err" id="a-e" hidden></p></fieldset>
   <details class="opt" id="more"><summary>{e('opt')}<small>{e('opt_help')}</small></summary><div class="optin">
   <fieldset class="f" id="o" aria-describedby="o-h"><legend>{e('ols')}</legend><p class="help" id="o-h">{e('ols_help')}</p><div class="two four">{ol}</div></fieldset>
   <fieldset class="f"><legend>{e('ranks')}</legend><div class="two"><div><label for="dr">{e('drank')}</label><input id="dr" type="text" inputmode="numeric" maxlength="9" aria-describedby="dr-e"><p class="err" id="dr-e" hidden></p></div><div><label for="ir">{e('irank')}</label><input id="ir" type="text" inputmode="numeric" maxlength="9" aria-describedby="ir-h ir-e"><p class="err" id="ir-e" hidden></p></div></div><p class="help" id="ir-h">{e('ir_help')}</p></fieldset>
   </div></details>
   <button class="go" type="submit">{e('go')}</button>{priv}
  </form>
 </div>
</section>
<noscript><p class="wrap nojs">{e('nojs')}</p></noscript>
<section id="out" class="out" hidden><div class="wrap">
 <div class="outtop"><div class="outhead"><h2 id="out-h" tabindex="-1">{e('res')}</h2><p id="out-l"></p><p id="out-s" class="sum" hidden></p><div id="tiles" class="tiles"></div><button type="button" id="edit" class="link">{e('change')}</button></div>
 <aside id="vtop" class="vtop" aria-label="{e('vid_top')}"></aside></div>
 <p id="live" class="sr" aria-live="polite"></p>
 <div id="first"></div>
 <p class="trust">{e('trust')} <a href="{CO}" target="_blank" rel="noopener">{e('cutoffs')}</a></p>
 <div id="rank" class="rank" hidden></div>
 <h2 id="rest" class="rest" hidden>{e('rest')}</h2>
 <div class="tools"><label for="q">{e('find')}</label><input id="q" type="search" maxlength="60"><p class="key" aria-hidden="true"><span><i class="y"></i>{e('k_yes')}</span><span><i class="n"></i>{e('k_no')}</span><span><i class="x"></i>{e('k_nil')}</span><small>{e('k_dots')}</small></p></div>
 <p id="shut" class="shut" hidden></p>
 <details id="apt" class="apt" hidden></details>
 <div id="lists"></div>
 <div class="next" id="next"><h2>{e('next')}</h2><ol>{nx}</ol><p class="btns"><a class="btn" href="{HB}" target="_blank" rel="noopener">{e('handbook')}</a><a class="btn" href="{CO}" target="_blank" rel="noopener">{e('cutoffs')}</a><button type="button" class="btn" id="print">{e('save')}</button><a class="btn wa" id="wa" href="https://wa.me/" target="_blank" rel="noopener">{e('share')}</a></p></div>
</div></section>
<section class="video" id="video"><div class="wrap all"><div><h2>{nb('vid')}</h2><p>{nb('vid_p')}</p></div><ul class="vids">{vd}</ul>
  <p class="vh">{e('vid_how')}</p><p class="btns"><a class="btn yt" href="https://www.youtube.com/@nerdbyteai?sub_confirmation=1" target="_blank" rel="noopener">{e('sub')}</a><a class="btn" href="https://www.youtube.com/@nerdbyteai/videos" target="_blank" rel="noopener">{e('vid_all')}</a></p></div>
<div class="wrap" id="join"><div><h2>{e('join')}</h2><p>{e('join_p')}</p></div><p class="btns"><a class="btn wa" href="https://whatsapp.com/channel/0029VbEc8AzEVccFOXR0RX03" target="_blank" rel="noopener">{e('join_wa')}</a><a class="btn" href="https://forms.gle/vCnXe5R63GoYqWff6" target="_blank" rel="noopener">{e('join_live')}</a></p></div>
<div class="wrap"><div><h2>{e('guide')}</h2><p>{e('guide_p')}</p></div><p class="btns"><a class="btn" id="guide" href="{GUIDE}" target="_blank" rel="noopener">{e('guide')}</a></p></div></section>
<section class="faq"><div class="wrap"><h2>{e('how')}</h2>{fq}</div></section>
</main>
<footer><div class="wrap"><p>{e('foot')}</p><p><strong>{e('foot_src')}:</strong> <a href="{CO}" target="_blank" rel="noopener">UGC cut-offs 2025/2026</a>, <a href="{HB}" target="_blank" rel="noopener">UGC handbook 2025/2026</a>, <a href="https://ugc.ac.lk/downloads/statistics/stat_2024/Chapter%202.pdf" target="_blank" rel="noopener">UGC Statistics 2024</a>, <a href="https://wpedu.lk/al/dashboard" target="_blank" rel="noopener">A/L 2026 totals, Western Province Department of Education</a>, <a href="https://github.com/madukamalruk/sri-lanka-ugc-cutoffs-dataset" target="_blank" rel="noopener">cut-off dataset</a>. {e('foot_data')}</p></div></footer>
<script type="application/json" id="words">{safe(js)}</script>
<script src="/assets/app.js?v={V}" defer></script>
</body>
</html>
'''
os.makedirs('public/si',exist_ok=True); os.makedirs('public/ta',exist_ok=True)
for l,p in (('en','index.html'),('si','si/index.html'),('ta','ta/index.html')): open('public/'+p,'w',encoding='utf-8',newline='\n').write(page(l))
open('public/404.html','w',encoding='utf-8',newline='\n').write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | NerdByte</title><link rel="stylesheet" href="/assets/style.css?v='+V+'"></head><body><main class="lost"><h1>This page does not exist</h1><p><a class="btn" href="/">English</a> <a class="btn" href="/si/">සිංහල</a> <a class="btn" href="/ta/">தமிழ்</a></p></main></body></html>\n')
open('public/robots.txt','w',newline='\n').write(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
open('public/sitemap.xml','w',newline='\n').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+''.join(f'<url><loc>{BASE}{PATH[l]}</loc>'+''.join(f'<xhtml:link rel="alternate" hreflang="{x}" href="{BASE}{PATH[x]}"/>' for x in PATH)+'</url>' for l in PATH)+'</urlset>\n')
print('pages written',V,{p:os.path.getsize('public/'+p) for p in('index.html','si/index.html','ta/index.html')})
