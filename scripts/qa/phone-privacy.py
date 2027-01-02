# Does the phone number from step 1 reach anyone but our Worker? Runs the real Meta pixel script with every request to Meta
# answered here, types a number, ticks the box, and looks for the number (plain or hashed) in every request. Exit 1 on a leak.
#   uv run --with playwright python scripts/qa/phone-privacy.py <baseUrl>      (a production build: previews do not load the pixel)
import sys,json,hashlib,re,urllib.parse
from playwright.sync_api import sync_playwright
base=sys.argv[1]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
N="2035550147"; forms=[N,"1"+N,"+1"+N,"(203) 555-0147","203-555-0147","203 555 0147"]
bad={f:hashlib.sha256(f.encode()).hexdigest() for f in forms}; bad.update({"md5 "+f:hashlib.md5(f.encode()).hexdigest() for f in forms}); bad["sha1"]=hashlib.sha1(("1"+N).encode()).hexdigest()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",headless=True,args=["--disable-blink-features=AutomationControlled"])
    cx=b.new_context(user_agent=UA,viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=1); p=cx.new_page(); reqs=[]; leads=[]
    cx.on("request",lambda r:reqs.append((r.method,r.url,(r.post_data_buffer or b"").decode("latin1"))))
    cx.route("**://www.facebook.com/**",lambda r:r.fulfill(status=200,body="")); cx.route("**/v1/checkout",lambda r:r.abort())
    cx.route("**/v1/config",lambda r:r.fulfill(status=200,headers={"access-control-allow-origin":base},body=json.dumps({"applicationId":"sq0idp-h8cKmHX6oHge0CsQ2AX8GA","locationId":"LXRK3QZ3QRHGD","mode":"production"})))
    cx.route("**://challenges.cloudflare.com/**",lambda r:r.abort())
    def lead(r):
        if r.request.method=="POST": leads.append(r.request.post_data_json)
        r.fulfill(status=200,headers={"access-control-allow-origin":base,"access-control-allow-headers":"content-type","content-type":"application/json"},body='{"ok":true}')
    cx.route("**/v1/lead",lead)
    p.goto(base+"/website-funnel-kit/checkout?utm_source=qa",wait_until="load"); p.wait_for_timeout(4500)
    def go():
        p.fill("#s1-first","Zqname"); p.fill("#s1-email","zq@productchamp.io"); p.click("#s1-phone"); p.fill("#s1-phone",""); p.type("#s1-phone",N); p.wait_for_timeout(200)
        if p.locator("#s1-text").count(): p.check("#s1-text")
        p.click("[data-step1] button"); p.wait_for_timeout(5000)
    go(); p.click(".v2co-to button"); p.wait_for_timeout(1500); p.fill("#s1-first","Zqnamee"); p.click("[data-step1] button"); p.wait_for_timeout(3000); p.click(".v2co-bump input"); p.wait_for_timeout(800)
    print("leads",json.dumps(leads)[:700])
    hit=0
    for m,u,d in reqs:
        raw=u+"\n"+d; un=urllib.parse.unquote(urllib.parse.unquote(raw)); ours="/v1/lead" in u
        h=[k for k,v in bad.items() if v in un]; plain=bool(re.search(r"203\D{0,3}555\D{0,2}0147",un))
        if "facebook" in u:
            keys=sorted(set(re.findall(r"(ud(?:ff)?\[\w+\])",un))); print("FB",re.search(r"ev=(\w+)",un) and re.search(r"ev=(\w+)",un).group(1),keys, "PHONE HASH" if h else "", "PHONE PLAIN" if plain else "")
            if "formFeatures" in un: print("   ",re.findall(r'"name":"(\w*)"',un),re.findall(r'"valueMeaning":"(\w+)"',un))
        if (h or plain) and not ours: hit+=1; print("LEAK",m,u[:120],h,plain)
    print("requests",len(reqs),"hosts",sorted({urllib.parse.urlparse(r[1]).netloc for r in reqs}),"leaks",hit); assert any("facebook.com/tr" in r[1] and "udff" in urllib.parse.unquote(r[1]+r[2]) for r in reqs), "the pixel did not run, so this proves nothing"; b.close(); sys.exit(bool(hit))
