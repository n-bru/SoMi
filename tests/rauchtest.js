// Rauchtest für SoMi: startet einen lokalen Server, spielt Einrichtung, Lerngruppen, Sicherung und Sperre durch.
// Aufruf im Repo-Ordner: node tests/rauchtest.js   (braucht Playwright mit Chromium)
const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,"..");
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(f.endsWith("/"))f+="index.html";
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{"Content-Type":{".html":"text/html",".js":"text/javascript",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png"}[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(r)}).listen(8765);
const ok=(c,m)=>{if(!c)throw new Error("FEHLER: "+m);console.log("✓ "+m)};
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({acceptDownloads:true}),p=await ctx.newPage(),errs=[];
  p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
  const dlgBtn=async t=>{await p.locator(".cele button",{hasText:t}).last().click()};
  // Beim Erfassen ist die Menüleiste ausgeblendet (ab 0.4.5): erst zurück, dann Menü
  const nav=async x=>{while(await p.evaluate(()=>document.body.classList.contains("erf")))await p.click(".erhd button[aria-label='Zurück']");await p.click("nav >> text="+x)};
  const sub=async t=>{await nav("Einstellungen");await p.click(`.card.tap:has-text('${t}')`)};
  const dlgIn=async v=>{await p.fill("#dlgIn",v);await p.press("#dlgIn","Enter")};
  await p.goto("http://localhost:8765/beta/");await p.waitForSelector("h1");
  ok(await p.locator("h1",{hasText:"Heute"}).count()===1,"Startseite Heute");
  ok(await p.locator("text=Einrichtung: noch 3 von 3").count()===1,"Einrichtung mit 3 Schritten");
  // 1. App-Sperre
  await p.click("button:has-text('Code für die App-Sperre festlegen')");
  await p.locator('input.sw').first().check();
  await dlgIn("2468");await dlgIn("2468");
  await p.waitForSelector("text=SoMi ist jetzt gesperrt und verschlüsselt");
  await p.waitForTimeout(200);const raw=await p.evaluate(async()=>await idbGet(KEY));
  ok(await p.evaluate(()=>STORE==="idb"&&localStorage.getItem("somi-beta")===null),"Daten liegen in IndexedDB, nicht im localStorage");
  ok(raw.includes('"somiEnc":1')&&!raw.includes("groups"),"Speicher verschlüsselt");
  // 2. Beispielklasse
  await p.click("button:has-text('Fiktive Beispielklasse laden')");
  ok(await p.locator("text=Tippe auf „Sicherung speichern“").count()===1,"Einrichtung führt weiter zur Sicherung");
  await nav("Lerngruppen");ok(await p.locator("text=DEMO Mathe").count()>0,"Beispielklasse geladen");
  // eigene Lerngruppe
  await p.click("text=+ Lerngruppe");await p.fill("#gcls","7b");await p.click("button:has-text('E-Kurs')");await p.click("button:has-text('Anlegen')");
  ok(await p.locator("h1",{hasText:"7B Mathe E"}).count()===1,"Lerngruppe 7B Mathe E angelegt");
  await p.click("text=+ Schüler:in");ok(await p.inputValue("#scode")==="7B-01","Kürzel-Vorschlag 7B-01");
  await p.click("button:has-text('Hinzufügen')");await p.click("button:has-text('Hinzufügen')");
  await p.fill("#scode","Max Muster");await p.click("button:has-text('Hinzufügen')");
  ok(await p.locator(".toast",{hasText:"keinen Namen"}).count()===1,"Namen werden abgelehnt");
  await p.click("button:has-text('Abbrechen')");
  ok(await p.locator(".card.tap .code").count()===2,"zwei Kürzel in der Gruppe");
  await p.locator(".card.tap",{hasText:"7B-02"}).click();
  await p.click("button:has-text('Nachteilsausgleich')");await p.fill("#na","Mehr Zeit");await p.locator("#na").blur();
  ok(await p.locator(".pick .on",{hasText:"Nachteilsausgleich"}).count()===1,"Profil gesetzt");
  await p.click("text=‹ Zurück");
  // Archivieren
  await p.click("text=Lerngruppe archivieren");await dlgBtn("Archivieren");
  ok(await p.locator("text=Archiviert am").count()===1,"archiviert");
  await p.locator("text=Wieder aktivieren").click();
  // 3. Sicherung
  await sub("Sperre und Daten");
  await p.click("button:has-text('Sicherung speichern')");
  await dlgIn("geheim123");await dlgIn("geheim123");await dlgBtn("Merken");
  const [dl]=await Promise.all([p.waitForEvent("download"),dlgBtn("Verstanden")]);
  const file=path.join(require("os").tmpdir(),"somi-test.json");await dl.saveAs(file);
  const sic=JSON.parse(fs.readFileSync(file,"utf8"));ok(sic.somi===1&&sic.ct&&!JSON.stringify(sic).includes("7B-01"),"Sicherung verschlüsselt, ohne Klartext");
  ok(await p.locator("text=Einrichtung: noch").count()===0,"Einrichtung fertig");
  // Gruppe löschen (vor Fristende, doppelte Rückfrage) und aus Sicherung wiederherstellen
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"7B Mathe E"}).click();
  await p.click("text=Lerngruppe archivieren");await dlgBtn("Archivieren");
  await p.click("button:text-is('Löschen')");await dlgBtn("Endgültig löschen");await dlgBtn("Ja, löschen");
  ok(await p.locator(".card.tap",{hasText:"7B Mathe E"}).count()===0,"Gruppe gelöscht");
  // Laden: Löschung bleibt (neuere Löschung gilt), also in frischem Kontext laden
  const c2=await b.newContext(),p2=await c2.newPage();p2.on("pageerror",e=>errs.push(e.message));
  await p2.goto("http://localhost:8765/beta/");await p2.waitForSelector("h1");await p2.click("nav >> text=Einstellungen");await p2.click(".card.tap:has-text('Sperre und Daten')");
  await p2.setInputFiles("#imp",file);await p2.fill("#dlgIn","falsch123");await p2.press("#dlgIn","Enter");
  await p2.waitForSelector(".toast:has-text('Passwort falsch')");await p2.fill("#dlgIn","geheim123");await p2.press("#dlgIn","Enter");
  await p2.click("button:has-text('Übernehmen')");
  ok(await p2.locator(".card.tap",{hasText:"7B Mathe E"}).count()===1,"Sicherung auf neuem Gerät geladen");
  ok(await p2.locator("text=DEMO").count()===0,"Beispielklasse nicht in der Sicherung");
  ok(await p2.evaluate(()=>db.obs.every(o=>!o.demo)),"keine Beispiel-Einträge in der Sicherung");
  // Sperre nach Neuladen
  await p.reload();ok(await p.locator("#lock").count()===1,"Nach Neustart gesperrt");
  for(const d of "1111")await p.click(`#lock .keys button:text-is("${d}")`);
  await p.waitForSelector("#lock:has-text('Falscher Code')");
  for(const d of "2468")await p.click(`#lock .keys button:text-is("${d}")`);
  await p.waitForSelector("#lock",{state:"detached"});ok(true,"Entsperrt mit richtigem Code");
  ok(await p.locator("text=DEMO Mathe").count()>0,"Daten nach Entsperren da");
  // 0.2 Sonstige Mitarbeit: Erfassen, Sichtschutz, nur Rückmeldung, Übersicht
  await nav("Heute");ok(await p.locator(".hrow").count()===2&&/ohne Eintrag|alle mit Eintrag/.test(await p.locator(".hrow:has-text('DEMO Mathe') .nm").innerText())&&await p.locator(".stat").count()===0,"Heute: eine Zeile pro Gruppe mit Zusatzinfo, keine Zahlenkacheln");
  // 0.6.12 Runde Mathe und Sport: eine Bewertung „Sonstige Mitarbeit“, ein Tippen speichert und geht weiter
  {const n0=await p.evaluate(()=>db.obs.length);await p.click(".hrow:has-text('DEMO Mathe') >> button:has-text('Runde')");
   ok(await p.evaluate(()=>JSON.stringify(ER.ks)==='["som"]')&&await p.locator(".mxw .mx:not(.mxh)").count()===1&&await p.locator(".seqk:has-text('Sonstige Mitarbeit')").count()===1,"Mathe-Runde: nur Sonstige Mitarbeit");
   {const vp=p.viewportSize();for(const [w,h] of [[375,548],[390,664]]){await p.setViewportSize({width:w,height:h});
    ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&[...document.querySelectorAll(".mx button[data-s]")].every(b=>b.getBoundingClientRect().height>=40)),`${w}×${h}: Runde Sonstige Mitarbeit ohne Scrollen`)}await p.setViewportSize(vp)}
   await p.click(".pad button[data-k='som'][data-s='3']");ok(await p.evaluate(n=>db.obs.length===n+1&&db.obs.at(-1).k==="som"&&ER.i===1,n0)&&await p.locator(".seqsus:has-text('DEMO-02')").count()===1,"Tippen speichert und geht weiter");
   await p.click(".seqhd button[aria-label^='Zurück']");await p.click(".pad button[data-k='som'][data-s='2']");ok(await p.evaluate(n=>db.obs.length===n+1&&db.obs.at(-1).s==="2"&&ER.i===1,n0),"Zurück und neu tippen ersetzt");
   ok(await p.evaluate(()=>{const o=s=>({k:"som",s,d:today()});return genug([o("3"),o("2"),o("3")])&&!genug([{k:"mot",s:"3"},{k:"mot",s:"2"},{k:"mot",s:"3"}])}),"Notenvorschlag ab 3 Einträgen Sonstige Mitarbeit");
   await p.click("button:has-text('Einzeln bewerten')");ok(await p.locator(".chips.one button").count()===1,"Einzeln: nur Sonstige Mitarbeit");
   await nav("Heute");const a0=await p.evaluate(()=>db.att.length);await p.click(".hrow:has-text('DEMO Sport') >> button:has-text('Runde')");
   ok(await p.evaluate(()=>JSON.stringify(ER.ks)==='["sos"]')&&await p.locator(".stp").count()===1,"Sport-Runde: Status plus Sonstige Mitarbeit");
   {const vp=p.viewportSize();await p.setViewportSize({width:375,height:548});ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),"375×548: Sport-Runde ohne Scrollen");await p.setViewportSize(vp)}
   await p.click(".pad button[data-k='sos'][data-s='4']");ok(await p.evaluate(a=>ER.i===1&&db.obs.at(-1).k==="sos"&&db.att.length===a+1&&db.att.at(-1).st==="akt",a0),"Sport: Tippen speichert, Status aktiv, weiter");
   await p.evaluate(([n,a])=>{db.obs=db.obs.slice(0,n);db.att=db.att.slice(0,a);db.rvoll=true;save()},[n0,a0]);await nav("Heute")}
  // 0.4.3 Ganze Klasse: feste Kriterien und Störungs-Knopf pro Kind auf einem Bildschirm
  await p.click(".hrow:has-text('DEMO Mathe') >> button:has-text('Runde')");ok(await p.locator("h1",{hasText:"Erfassen"}).count()===1,"Erfassen geöffnet");
  ok(await p.locator(".seqsus:has-text('DEMO-01')").count()===1&&await p.locator("text=Was hast du heute beobachtet?").count()===0,"Runde startet ohne Kriterienwahl");
  {const vp=p.viewportSize();for(const [w,h] of [[375,548],[390,664],[430,740]]){await p.setViewportSize({width:w,height:h});
  ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.querySelector("#erT").getBoundingClientRect().bottom<=innerHeight),`${w}×${h}: Runde passt ohne Scrollen, Stichwort sichtbar`)}
  await p.setViewportSize({width:390,height:664});
  ok(await p.evaluate(()=>{const s=document.querySelector(".stb").getBoundingClientRect(),w=document.querySelector(".padwrap").getBoundingClientRect();return s.bottom<=innerHeight&&w.bottom<=innerHeight&&scrollY===0&&!document.querySelector("nav").offsetParent}),"iPhone: alle Knöpfe der Runde ohne Scrollen, Menüleiste ausgeblendet");
  await p.setViewportSize(vp)}
  ok(await p.evaluate(()=>JSON.stringify(ER.ks)===JSON.stringify(["qual","kont","selbst","koop"])),"immer Qualität, Beteiligung, Selbstständigkeit, Kooperation");
  ok(await p.locator(".seqk:has-text('Präsentation')").count()===0&&await p.locator(".seqk:has-text('Werkzeuge')").count()===0,"Präsentation & Co. nicht in der Runde, Werkzeuge nur zugeschaltet");
  let s0=await p.evaluate(()=>db.obs.length),a0=await p.evaluate(()=>db.asv.length);
  await p.click(".pad button[data-k='qual'][data-s='2']");await p.click(".pad button[data-k='kont'][data-s='3']");
  ok(await p.locator(".seqsus:has-text('DEMO-01')").count()===1&&await p.locator(".pad button.cur").count()===2,"Tippen speichert, bleibt beim Kind");
  await p.click(".pad button[data-k='qual'][data-s='3']");ok(await p.evaluate(n=>db.obs.length===n+2&&db.obs.at(-1).s==="3"&&db.obs.at(-1).k==="qual",s0),"neue Stufe ersetzt die alte");
  await p.click(".pad button[data-k='kont'][data-s='3']");ok(await p.evaluate(n=>db.obs.length===n+1,s0),"nochmal tippen nimmt zurück");
  await p.click("button.stb");await p.fill("#dlgIn","");await p.press("#dlgIn","Enter");
  ok(await p.evaluate(n=>db.asv.length===n,a0)&&await p.locator("button.stb.cur").count()===0,"Störung ohne Notiz wird nicht gespeichert");
  await p.click("button.stb");await dlgIn("Fiktiv: Arbeitsblatt zerrissen");
  ok(await p.evaluate(n=>db.asv.length===n+1&&db.asv.at(-1).m==="stoer"&&db.asv.at(-1).t==="Fiktiv: Arbeitsblatt zerrissen",a0)&&await p.locator("button.stb.cur").count()===1,"Knopf massive Unterrichtsstörung mit Pflicht-Notiz");
  await p.click("button:has-text('Weiter ›')");ok(await p.locator(".seqsus:has-text('DEMO-02')").count()===1,"Weiter: nächstes Kind");
  await p.click("button:has-text('abwesend')");ok(await p.locator(".seqsus:has-text('DEMO-03')").count()===1,"nicht anwesend: ganzes Kürzel übersprungen");
  ok(await p.evaluate(([n,m])=>db.obs.length===n+1&&db.asv.length===m+1,[s0,a0]),"nur Getipptes gespeichert");
  await p.click(".seqhd button[aria-label^='Zurück']");await p.click(".seqhd button[aria-label^='Zurück']");
  ok(await p.locator(".pad button.cur[data-k='qual'][data-s='3']").count()===1&&await p.locator("button.stb.cur").count()===1,"Zurück zeigt die Auswahl");
  await p.evaluate(()=>{ER.i=99;render()});
  ok(await p.locator(".seqdone:has-text('1 bewertet')").count()===1,"Fertig-Anzeige");
  await p.evaluate(([n,m])=>{db.obs=db.obs.slice(0,n);db.asv=db.asv.slice(0,m);save()},[s0,a0]);
  await p.click(".pick button:has-text('Einzeln bewerten')");ok(await p.locator(".tile").count()>0,"Umschalten auf Einzeln");
  ok(await p.locator(".pad.st button[data-s='3']",{hasText:"erfüllt"}).count()===1&&await p.locator(".pad.st .nt").count()===(await p.evaluate(()=>SHOW)?4:0),"Stufenknöpfe: Notenwert nur ohne Sichtschutz");
  await p.evaluate(()=>{SHOW=true;render()});ok(await p.locator(".pad.st .nt").count()===4,"Noten zeigen: Notenwert unter den Stufen");await p.evaluate(()=>{SHOW=false;render()});
  if(process.env.SHOT2)await p.locator(".padwrap").first().screenshot({path:process.env.SHOT2});
  {const vp=p.viewportSize();await p.setViewportSize({width:320,height:360}); // klein, damit die Kürzel-Liste scrollt (wie große Klassen)
  const sc=await p.evaluate(()=>{const w=document.querySelector(".tilew");w.scrollTop=w.scrollHeight;return w.scrollTop});ok(sc>0,"Einzeln: Kürzel-Liste scrollt");
  ok(await p.evaluate(()=>{const w=document.querySelector(".tilew"),s=w.scrollTop;[...w.querySelectorAll(".tile:not(:has(.tag.zd))")].pop().click();return s>0&&Math.abs(document.querySelector(".tilew").scrollTop-s)<2}),"Einzeln: Antippen springt nicht nach oben (0.5.12)");
  await p.click(".erf button:has-text('Auswahl aufheben')");await p.setViewportSize(vp)}
  const n0=await p.evaluate(()=>db.obs.length);ok(n0>0,"Beispielklasse hat fiktive Einträge");
  await p.click(".pad button[data-s='3']");ok(await p.locator(".toast",{hasText:"Tippe zuerst"}).count()===1,"ohne Auswahl keine Note");
  await p.click(".chips button:has-text('Kooperation')");
  await p.click(".tile[aria-label='DEMO-01']");await p.click(".tile[aria-label='DEMO-02']");
  ok(await p.locator("text=2 ausgewählt").count()===1,"Mehrfachauswahl");
  await p.fill("#erT","Gruppenarbeit Station 3");await p.click(".pad button[data-s='3']");
  await p.waitForSelector(".toast:has-text('2 Einträge gespeichert')");
  ok(await p.locator(".toast",{hasText:": +"}).count()===0,"Sichtschutz: Stufe nicht im Hinweis");
  let o=await p.evaluate(()=>db.obs.slice(-2));ok(o.length===2&&o.every(x=>x.s==="3"&&!x.n&&x.k==="koop"&&x.t==="Gruppenarbeit Station 3"&&!x.fb),"zwei Einträge mit Kriterium, Note und Stichwort");
  ok(await p.locator(".tile.on").count()===0&&await p.locator(".tile[aria-label='DEMO-01'] .done").count()===1,"Auswahl zurückgesetzt, Haken für heute");
  ok(await p.locator("label.swr:has-text('Nur Rückmeldung')").count()===0,"kein Schalter „Nur Rückmeldung“ mehr (0.4.7)");
  await p.click(".tile[aria-label='DEMO-03']");await p.click(".pad button[data-s='1']");
  o=await p.evaluate(()=>db.obs.at(-1));ok(o.fb===false&&o.s==="1","neuer Eintrag zählt immer");
  await p.evaluate(()=>{const x=db.obs.at(-1);x.fb=true;save()});// alter Eintrag als Rückmeldung bleibt gültig
  await p.click(".pad button[data-s='2']");// ohne Auswahl
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();await p.click("button:has-text('Übersicht Sonstige Mitarbeit')");ok(await p.locator("h1",{hasText:"Übersicht"}).count()===1,"Übersicht geöffnet");
  ok(await p.evaluate(()=>[...document.querySelectorAll(".tbl tbody tr")].every(tr=>{const c=tr.cells;return !/[+−o]|\d/.test(c[2].innerText)&&!/[+−]/.test(c[3].innerText)})),"Sichtschutz: keine Noten in der Übersicht");
  await p.click("button:has-text('Noten zeigen')");ok(await p.locator(".tbl tr:has-text('DEMO-01')").innerText().then(t=>t.includes("+")),"Noten zeigen");
  ok(await p.evaluate(()=>noteOf(2)==="2"&&noteOf(2.34)==="2-"&&noteOf(2.66)==="3+"&&noteOf(1)==="1"&&noteOf(5.9)==="6"&&mean([{s:"4"},{s:"3"}])===1.5),"Umrechnung Stufen in Note mit + und −");
  ok(await p.evaluate(()=>{const z=[{k:"qual",s:"3"},{k:"qual",s:"3"},{k:"qual",s:"3"},{k:"port",s:"1"}];db.kgw={qual:1};const a=noteMean(z)===3.5;db.kgw={qual:3};const b=noteMean(z)===2.75;const c=!okKgw({qual:4})&&!okKgw({xyz:2})&&okKgw({qual:2})&&okKgw({mot:5})&&!okKgw({mot:6});delete db.kgw;return a&&b&&c}),"Notenvorschlag: erst je Kriterium, dann gewichtet");
  ok(await p.evaluate(()=>!genug([{k:"qual"},{k:"qual"},{k:"qual"}])&&!genug([{k:"qual"},{k:"port"}])&&genug([{k:"qual"},{k:"qual"},{k:"port"}])),"Notenvorschlag erst ab 3 Beobachtungen in 2 Kriterien");
  ok(await p.evaluate(()=>okObs({id:"a",gid:"b",sid:"c",k:"qual",s:"3",d:"2026-01-01",upd:1})&&!okObs({id:"a",gid:"b",sid:"c",k:"qual",s:"5",d:"2026-01-01",upd:1})&&okObs({id:"a",gid:"b",sid:"c",k:"qual",n:"2+",d:"2026-01-01",upd:1})),"Prüfhelfer: Stufe neu, Note alt gültig");
  ok(await p.locator(".tbl tr:has-text('DEMO-03')").innerText().then(t=>/ \+[12]/.test(t)),"Rückmeldung zählt nicht mit");
  await p.click(".tbl tr:has-text('DEMO-01')");ok(await p.locator("text=Sonstige Mitarbeit in DEMO Mathe").count()===1,"Einträge auf der Kürzel-Seite");
  const c1=await p.locator(".obsl li").count();await p.locator(".obsl li").first().locator("button[aria-label='Eintrag löschen']").click();
  ok(await p.locator(".obsl li").count()===c1-1,"Eintrag gelöscht");await p.click(".toast button:has-text('Rückgängig')");
  ok(await p.locator(".obsl li").count()===c1,"Löschen rückgängig");
  await sub("Noten berechnen");await p.locator("label.swr:has-text('Hausaufgaben') input").check();
  ok(await p.evaluate(()=>!db.kgw&&kgw("qual")===2&&kgw("kont")===1),"Qualität zählt standardmäßig doppelt");
  await p.locator('[aria-label="Gewicht Qualität der Beiträge"] button',{hasText:"1×"}).click();
  ok(await p.evaluate(()=>db.kgw&&db.kgw.qual===1),"Gewicht je Kriterium einstellbar");
  await p.locator('button',{hasText:"Gewichte zurücksetzen"}).click();
  ok(await p.evaluate(()=>!db.kgw),"Gewichte zurückgesetzt");
  await p.screenshot({path:process.env.SHOT||"/dev/null",fullPage:true}).catch(()=>{});
  await nav("Heute");await p.click(".hrow:has-text('DEMO Mathe') >> button:has-text('Runde')");
  ok(await p.locator(".pad button[data-k='hausa']").count()===4,"Kriterium Hausaufgaben zuschaltbar");
  ok(await p.evaluate(()=>!okObs({id:"a",gid:"b",sid:"c",k:"qual",n:"7",d:"2026-01-01"})&&!okObs({id:"a",gid:"b",sid:"c",k:"x",n:"2",d:"2026-01-01"})&&okObs({id:"a",gid:"b",sid:"c",k:"qual",n:"2+",d:"2026-01-01"})),"Prüfhelfer okObs");
  // Sport: Stundenstatus
  await nav("Heute");await p.click(".hrow:has-text('DEMO Sport') >> button:has-text('Status')");
  ok(await p.locator("h1",{hasText:"Stundenstatus"}).count()===1,"Sport: Stundenstatus geöffnet");
  const sa0=await p.evaluate(()=>db.asv.length);
  await p.click("button.stb");await dlgIn("Fiktiv: Ball weggeschossen");ok(await p.evaluate(n=>db.asv.length===n+1&&db.asv.at(-1).t==="Fiktiv: Ball weggeschossen"&&ER.i===0,sa0),"Sport: Störung im Stundenstatus, bleibt beim Kind");
  await p.click("button.stb");ok(await p.evaluate(n=>db.asv.length===n,sa0),"Sport: Störung zurückgenommen");
  // 0.5.6 Schulplaner: Tippen merkt „fehlt“, wird mit dem Status gespeichert, Tippen nimmt zurück
  await p.click("button.plb");ok(await p.evaluate(()=>ER.np[msOf(groupById(ER.gid))[0].id]===true&&ER.i===0)&&await p.locator("button.plb.cur").count()===1,"Sport: Schulplaner fehlt vorgemerkt");
  await p.click("button.plb");ok(await p.locator("button.plb.cur").count()===0,"Sport: Schulplaner zurückgenommen");await p.click("button.plb");
  {const vp=p.viewportSize();for(const [w,h] of [[375,548],[390,664],[430,740]]){await p.setViewportSize({width:w,height:h});
  ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&[...document.querySelectorAll(".seqc button")].every(b=>b.getBoundingClientRect().bottom<=innerHeight)),`${w}×${h}: Stundenstatus mit Schulplaner ohne Scrollen`)}
  await p.setViewportSize(vp)}
  await p.click(".stgrid button:has-text('aktiv')");await p.click(".stgrid button:has-text('ohne Sportsachen')");await p.click(".stgrid button:has-text('sportunfähig')");
  await p.click("button:has-text('Alle übrigen: aktiv')");ok(await p.locator(".seqdone:has-text('4 aktiv')").count()===1,"Sport: alle übrigen aktiv");
  ok(await p.evaluate(()=>db.att.length===6&&db.att.every(okAtt)),"Sport: 6 Status gespeichert");
  ok(await p.evaluate(()=>db.att.filter(a=>a.np).length===1&&db.att.find(a=>a.np).st==="akt"&&!Object.keys(ER.np).length),"Sport: ohne Schulplaner mit Status gespeichert");
  ok(await p.evaluate(()=>!okAtt({id:"a",gid:"b",sid:"c",st:"abw",np:true,d:"2026-01-01",upd:1})&&!okAtt({id:"a",gid:"b",sid:"c",st:"akt",np:"ja",d:"2026-01-01",upd:1})&&okAtt({id:"a",gid:"b",sid:"c",st:"akt",np:true,d:"2026-01-01",upd:1})),"Prüfhelfer okAtt mit Schulplaner");
  await p.click("button:has-text('Letzte ansehen')");await p.click(".stgrid button:has-text('nicht anwesend')");
  ok(await p.evaluate(()=>db.att.length===6&&db.att.filter(a=>a.st==="abw").length===1),"Sport: Status ersetzt, nicht doppelt");
  await p.click("button:has-text('Zur Übersicht')");ok(await p.locator(".tbl tr:has-text('DEMO-02') td").nth(1).innerText().then(t=>t==="1"),"Sport-Übersicht zählt ohne Sachen");
  ok(await p.locator(".tbl tr:has-text('DEMO-01') td").nth(4).innerText().then(t=>t==="1"),"Sport-Übersicht zählt ohne Schulplaner");
  ok(await p.evaluate(()=>!okAtt({id:"a",gid:"b",sid:"c",st:"x",d:"2026-01-01",upd:1})),"Prüfhelfer okAtt");
  // 0.4.6 Sport: Kriterien nach SILP Sport, Runde als Matrix, Fragezeichen zeigt Ankertexte
  await nav("Heute");await p.click(".hrow:has-text('DEMO Sport') >> button:has-text('Runde')");
  ok(await p.evaluate(()=>JSON.stringify(ER.ks)==='["mot","kog","soz","arb"]')&&await p.locator(".mxh").count()===1,"Sport-Runde: Motorik, Wissen, Sozial- und Arbeitsverhalten als Matrix");
  const so0=await p.evaluate(()=>db.obs.length);await p.click(".pad button[data-k='mot'][data-s='3']");
  ok(await p.evaluate(n=>db.obs.length===n+1&&db.obs.at(-1).k==="mot"&&groupById(db.obs.at(-1).gid).fach==="Sport",so0),"Sport: Motorik gespeichert");
  await p.click(".seqk:has-text('Motorik')");ok(await p.locator(".cele:has-text('Kondition')").count()===1,"Fragezeichen zeigt Hinweis und Ankertexte");await dlgBtn("Schließen");
  ok(await p.evaluate(()=>{const z=[{k:"mot",s:"4"},{k:"kog",s:"1"}];return Math.abs(noteMean(z)-(5*1+1*5)/6)<1e-9}),"Sport: Gewicht Motorik 5, Wissen 1");
  // 0.5.8 Sport-Runde mit Stundenstatus: ohne Tippen „aktiv“, „nicht da“ geht weiter, Stufe hebt „nicht da“ auf
  await p.evaluate(()=>{ER.d=daysAgo(1);ER.i=0;ER.run={};render()});const sa1=await p.evaluate(()=>db.att.length);
  ok(await p.locator(".stp button.on",{hasText:"aktiv"}).count()===1,"Sport-Runde: Status aktiv vorausgewählt");
  {const vp=p.viewportSize();for(const [w,h] of [[375,548],[390,664],[430,740]]){await p.setViewportSize({width:w,height:h});
    ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&[...document.querySelectorAll(".mxw .mx:not(.mxh) button,.stp button,.seqc .three button")].every(b=>b.getBoundingClientRect().height>=40)),`${w}×${h}: Sport-Runde mit Status ohne Scrollen, Tippziele ab 40 px`)}await p.setViewportSize(vp)}
  await p.click(".stp button:has-text('o. Sachen')");ok(await p.evaluate(n=>db.att.length===n+1&&db.att.at(-1).st==="ohne"&&db.att.at(-1).d===daysAgo(1)&&ER.i===0,sa1),"Sport-Runde: Status gespeichert, bleibt beim Kind");
  await p.click(".pad button[data-k='kog'][data-s='4']");await p.click("button:has-text('Weiter')");
  ok(await p.evaluate(n=>db.att.length===n+1&&ER.i===1,sa1),"Sport-Runde: Weiter ändert gesetzten Status nicht");
  await p.click("button:has-text('Weiter')");ok(await p.evaluate(n=>{const g=groupById(ER.gid),a=attOf(g.id,msOf(g)[1].id,daysAgo(1));return db.att.length===n+2&&a&&a.st==="akt"},sa1),"Sport-Runde: ohne Tippen als aktiv gespeichert");
  await p.click(".stp button:has-text('nicht da')");ok(await p.evaluate(()=>{const g=groupById(ER.gid);return ER.i===3&&attOf(g.id,msOf(g)[2].id,daysAgo(1))?.st==="abw"}),"Sport-Runde: nicht da geht weiter");
  await p.click(".seqhd button[aria-label^='Zurück']");ok(await p.locator("text=Nicht anwesend. Stufe tippen").count()===1,"Sport-Runde: nicht da angezeigt");
  await p.click(".pad button[data-k='mot'][data-s='3']");ok(await p.evaluate(()=>{const g=groupById(ER.gid);return attOf(g.id,msOf(g)[2].id,daysAgo(1))?.st==="akt"&&db.att.every(okAtt)}),"Sport-Runde: Stufe hebt nicht da auf");
  await p.evaluate(()=>{ER.d=today()});
  await p.click(".pick.sm button:has-text('Status')");ok(await p.locator("h1",{hasText:"Stundenstatus"}).count()===1,"Sport: Umschalten auf Stundenstatus");
  // 0.3 Klassenarbeiten: anlegen, Punkte eintragen, Notenschlüssel, Notenspiegel, Gesamtvorschlag
  await p.evaluate(()=>{SHOW=false});await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();
  await p.click("button:has-text('Klassenarbeiten')");ok(await p.locator("h1",{hasText:"Klassenarbeiten"}).count()===1&&await p.locator(".card.tap",{hasText:"KA 1 (fiktiv)"}).count()===1,"Klassenarbeiten mit fiktiver Beispielarbeit");
  await p.click("button:has-text('+ Klassenarbeit')");await p.fill("#kdt","KA 2 Test");await p.click("button:has-text('Anlegen')");
  ok(await p.locator(".toast",{hasText:"Höchstpunktzahl"}).count()===1,"ohne Höchstpunktzahl keine Klassenarbeit");
  await p.fill("#kdm","40");await p.click("button:has-text('Anlegen')");ok(await p.locator("h1",{hasText:"KA 2 Test"}).count()===1,"Klassenarbeit angelegt");
  ok(await p.evaluate(()=>JSON.stringify(kaGr("-",40))==="[34,28,22,16,8]"&&JSON.stringify(kaGr("E",40))==="[35,29,23.5,18,7]"),"Notenschlüssel SILP 4.3 ohne Kurs und E/G");
  ok(await p.evaluate(()=>kaNoteP("-",40,40)==="1+"&&kaNoteP("-",40,34)==="1-"&&kaNoteP("-",40,28)==="2-"&&kaNoteP("-",40,30)==="2"&&kaNoteP("-",40,33)==="2+"&&kaNoteP("-",40,26)==="3+"&&kaNoteP("-",40,7.5)==="6"&&kaNoteP("-",40,0)==="6"),"Punkte in Note mit + und −");
  ok(await p.locator(".seqsus:has-text('DEMO-01')").count()===1,"Eintragen beginnt bei DEMO-01");
  await p.fill("#kp","50");await p.press("#kp","Enter");ok(await p.locator(".toast",{hasText:"von 0 bis 40"}).count()===1,"zu viele Punkte abgelehnt");
  await p.fill("#kp","30,5");await p.press("#kp","Enter");ok(await p.locator(".seqsus:has-text('DEMO-02')").count()===1,"Enter speichert und springt weiter");
  ok(await p.evaluate(()=>document.activeElement?.id==="kp"),"Punktefeld behält den Fokus");
  await p.click("button[aria-label='schreibt nach']");ok(await p.locator(".seqsus:has-text('DEMO-03')").count()===1,"schreibt nach: weiter");
  ok(await p.locator("button:has-text('Nachteilsausgleich …')").count()===1,"NA-Vermerk bei Profil Nachteilsausgleich");
  await p.click("button:has-text('Nachteilsausgleich …')");await p.locator(".cele label.swr input").check();await p.fill("#knat","Fiktiv: mehr Zeit");await dlgBtn("Fertig");
  ok(await p.locator("button:has-text('✓ NA gewährt')").count()===1,"NA gewährt sichtbar");
  for(const k of ["2","0"])await p.click(`.kpad button:text-is("${k}")`);await p.click("button[aria-label='Speichern und weiter']");
  await p.fill("#kp","12");await p.press("#kp","Enter");
  ok(await p.locator("button:has-text('Höchstpunkte')").count()===1,"eigene Höchstpunktzahl bei zieldifferent");await p.click("button:has-text('Höchstpunkte')");await dlgIn("20");await p.fill("#kp","15");await p.press("#kp","Enter");
  const ka=await p.evaluate(()=>db.ka.find(a=>a.t==="KA 2 Test"));const ids=await p.evaluate(()=>groupById(db.ka.find(a=>a.t==="KA 2 Test").gid).members);
  ok(ka.r[ids[0]].p===30.5&&ka.r[ids[1]].st==="nach"&&ka.r[ids[2]].na===true&&ka.r[ids[2]].nat==="Fiktiv: mehr Zeit"&&ka.r[ids[4]].mx===20&&ka.r[ids[4]].p===15,"Punkte, Status, NA-Vermerk und eigene Höchstpunktzahl gespeichert");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="KA 2 Test");return kaNote(a,groupById(a.gid).members[4])==="2"}),"zieldifferent: Note aus eigener Höchstpunktzahl");
  await p.click(".erhd button[aria-label='Zurück']");
  ok(await p.evaluate(()=>[...document.querySelectorAll(".spg b")].every(b=>b.innerText.includes("●"))&&[...document.querySelectorAll(".tbl tbody tr")].slice(0,5).every(tr=>!/\d/.test(tr.cells[2].innerText))),"Sichtschutz: Notenspiegel und Noten verborgen");
  await p.click("button:has-text('Noten zeigen')").catch(()=>{});
  ok(await p.locator(".tbl tr:has-text('DEMO-01')").first().innerText().then(t=>t.includes("30,5")&&/\b2\b/.test(t)),"Punkte und Note in der Tabelle");
  ok(await p.evaluate(()=>okKa({id:"a",gid:"b",t:"KA",d:"2026-01-01",max:40,sk:"-",r:{c:{p:12}},upd:1})&&!okKa({id:"a",gid:"b",t:"KA",d:"2026-01-01",max:40,sk:"-",r:{c:{p:41}},upd:1})&&!okKa({id:"a",gid:"b",t:"KA",d:"2026-01-01",max:40,sk:"X",r:{},upd:1})&&!okKa({id:"a",gid:"b",t:"",d:"2026-01-01",max:40,sk:"-",r:{},upd:1})&&okKa({id:"a",gid:"b",t:"KA",d:"2026-01-01",max:40,sk:"E",r:{c:{p:18,mx:20}},upd:1})),"Prüfhelfer okKa");
  ok(await p.evaluate(()=>Math.abs(gesamt(2,3)-2.6)<1e-9&&gesamt(null,3)===null),"Gesamtvorschlag 40/60");
  await p.click("text=‹ Zurück");await p.click("text=‹ Zurück");await p.click("button:has-text('Übersicht Sonstige Mitarbeit')");
  ok(await p.locator(".tbl thead th",{hasText:"Gesamt"}).count()===1&&await p.locator(".tbl thead th",{hasText:"KA"}).count()===1,"Übersicht mit Klassenarbeiten und Gesamt");
  await sub("Noten berechnen");await p.locator("label.swr:has-text('Noten mit + und −') input").uncheck();
  ok(await p.evaluate(()=>kaNoteP("-",40,40)==="1"&&kaNoteP("-",40,26)==="3"),"Tendenz abschaltbar");await p.locator("label.swr:has-text('Noten mit + und −') input").check();
  await p.locator('[aria-label="Anteil Mathe"] button',{hasText:"50 %"}).click();
  ok(await p.evaluate(()=>db.kaw.Mathe===50&&Math.abs(gesamt(2,3,"Mathe")-2.5)<1e-9&&!okKaw({Mathe:55})&&!okKaw({Kunst:50})),"Anteil schriftlich je Fach einstellbar");
  await p.locator('[aria-label="Anteil Mathe"] button',{hasText:"60 %"}).click();ok(await p.evaluate(()=>!db.kaw),"Mathe zurück auf 60 %");
  // ab 0.6.2 legt Sport praktische Prüfungen an; ältere schriftliche bleiben gültig und zählen mit
  ok(await p.evaluate(()=>{const g=db.groups.find(x=>x.demo&&x.fach==="Sport"),s=g.members[0],a=touch({id:uid(),gid:g.id,t:"Test Regeln",d:today(),max:20,sk:"-",r:{[s]:{p:18}},demo:true});db.ka.push(a);save();return okKa(a)&&kaNote(a,s)!=null&&kaMean(g.id,s)!=null}),"Ältere schriftliche Überprüfung in Sport bleibt gültig");
  // 0.5.0 Punktuelle Überprüfungen in Sport mit Gruppen
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Sport"}).click();await p.click("button:has-text('Punktuelle Überprüfungen')");
  ok(await p.locator(".card.tap",{hasText:"Handstand (fiktiv)"}).count()===1,"fiktive Überprüfung Handstand");
  await p.click("button:has-text('+ Punktuelle Überprüfung')");await p.click(".pick button:text-is('Motorischer Test')");ok(await p.locator("#kdm").count()===0,"Überprüfung: keine Punkte");
  await p.fill("#kdt","Cooper-Test Probe");await p.click("button:has-text('Anlegen')");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Cooper-Test Probe");return a&&a.k==="pue"&&a.b==="mot"&&a.art==="Motorischer Test"&&a.rg&&Object.keys(a.rg).length===6&&okKa(a)}),"Überprüfung angelegt, Gruppen übernommen");
  await p.click(".rgbar button:has-text('Gr. 2')");ok(await p.locator(".card b",{hasText:"Gruppe 2: 1 von 3"}).count()===1,"nur Gruppe 2");
  {const vp=p.viewportSize();for(const [w,h] of [[375,548],[390,664],[430,740]]){await p.setViewportSize({width:w,height:h});
  ok(await p.evaluate(()=>{const b=[...document.querySelectorAll(".kan .four button,.kan .padn button")].map(x=>x.getBoundingClientRect());return document.documentElement.scrollHeight<=innerHeight&&b.every(r=>r.bottom<=innerHeight&&r.height>=30)}),`${w}×${h}: Noten eintragen passt ohne Scrollen`)}
  await p.setViewportSize(vp)}
  await p.click(".pad button[data-n='2']");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Cooper-Test Probe"),m=groupById(a.gid).members;return a.r[m[1]]?.n==="2"&&!a.r[m[0]]&&plObs(a.gid,m[1]).some(o=>o.k==="mot"&&o.n==="2")}),"Note in Gruppe 2 gespeichert, zählt bei Motorik");
  await p.click(".pad button[data-n='3']");await p.click(".pad button[data-n='4']");ok(await p.locator("button:has-text('Weiter mit Gruppe')").count()===0&&await p.locator("text=Gruppe 2 fertig").count()===1,"Gruppe 2 fertig");
  ok(await p.evaluate(()=>document.body.classList.contains("erf")),"Noten eintragen als Vollbild");
  await p.click(".erhd button[aria-label='Zurück']");await p.click(".rgbar button:has-text('Gr. 1')");await p.click("button:text-is('Einteilen')");
  await p.locator("[aria-label='Gruppe für DEMO-01'] button",{hasText:"3"}).click();
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Cooper-Test Probe");return a.rg[groupById(a.gid).members[0]]===3}),"Gruppe umgeteilt");
  await p.locator("[aria-label='Gruppe für DEMO-01'] button",{hasText:"3"}).click();
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Cooper-Test Probe");return a.rg[groupById(a.gid).members[0]]==null}),"nochmal tippen nimmt heraus");
  await p.locator(".card button:text-is('Fertig')").click();
  ok(await p.evaluate(()=>!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"pue",r:{},upd:1})&&!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"pue",b:"qual",r:{},upd:1})&&!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"pue",b:"mot",rg:{s1:7},r:{},upd:1})&&!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"port",b:"mot",r:{},upd:1})&&okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"pue",b:"kog",art:"Sonstiges",rg:{s1:2},r:{s1:{n:"2-"}},upd:1})),"okKa prüft punktuelle Überprüfungen");
  ok(await p.evaluate(()=>!kritGew("Sport").some(k=>k.k==="pue")&&!plk({fach:"Mathe"}).some(k=>k.k==="pue")),"Überprüfung ohne eigenes Gewicht, nicht in Mathe");
  // 0.4.3 Störungen und gesonderte Leistungen (Präsentation, Heft, Übung)
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();
  ok(await p.locator("button:has-text('Verhalten')").count()===0,"kein Arbeits- und Sozialverhalten mehr");
  ok(await p.evaluate(()=>!okAsv({id:"a1",gid:"g1",sid:"s1",m:"xx",v:"+",d:"2026-11-05"})&&!okAsv({id:"a1",gid:"g1",sid:"s1",m:"stoer",v:"+",d:"2026-11-05"})&&okAsv({id:"a1",gid:"g1",sid:"s1",m:"stoer",v:"-",d:"2026-11-05"})&&okAsv({id:"a1",gid:"g1",sid:"s1",m:"av",v:"o",d:"2026-11-05"})),"okAsv prüft Fremddaten");
  await p.click("button:has-text('Präsentation, Heft, Übung')");ok(await p.locator("h1",{hasText:"Präsentation, Heft, Übung"}).count()===1&&await p.locator(".card.tap",{hasText:"Referat (fiktiv)"}).count()===1,"gesonderte Leistungen mit fiktivem Referat");
  await p.click("button:has-text('+ Präsentation, Heft oder Übung')");await p.click(".pick button:text-is('Portfolio, Heft')");await p.fill("#kdt","Heftkontrolle Test");
  ok(await p.locator("#kdm").count()===0,"Heft: keine Punkte");await p.click("button:has-text('Anlegen')");
  ok(await p.locator("h1",{hasText:"Heftkontrolle Test"}).count()===1,"Heftkontrolle angelegt");
  await p.click(".pad button[data-n='2+']");await p.click("button:text-is('fehlt')");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Heftkontrolle Test"),m=groupById(a.gid).members;return a.k==="port"&&a.max==null&&a.r[m[0]].n==="2+"&&a.r[m[1]].st==="fehlt"&&okKa(a)}),"Note direkt und „fehlt“ gespeichert");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Heftkontrolle Test");return plObs(a.gid,groupById(a.gid).members[0]).some(o=>o.k==="port"&&o.n==="2+")&&!kaOf(a.gid).some(x=>x.k)}),"zählt zur Sonstigen Mitarbeit, nicht zu den Klassenarbeiten");
  ok(await p.evaluate(()=>!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"port",max:10,sk:"-",r:{},upd:1})&&!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"qual",r:{},upd:1})&&!okKa({id:"x1",gid:"g1",t:"x",d:"2026-11-05",k:"port",r:{s1:{n:"7"}},upd:1})),"okKa prüft gesonderte Leistungen");
  await p.click(".erhd button[aria-label='Zurück']");await p.click("text=‹ Zurück");await p.click("button:has-text('+ Präsentation, Heft oder Übung')");await p.click(".pick button:text-is('Schriftliche Übung')");
  ok(await p.locator("#kdm").count()===1,"Schriftliche Übung mit Punkten");await p.fill("#kdm","20");await p.click("button:has-text('Anlegen')");
  await p.fill("#kp","15");await p.press("#kp","Enter");ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.k==="sue"&&a.max===20);return a&&kaNote(a,groupById(a.gid).members[0])!=null}),"Übung: Punkte ergeben Note");
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();await p.click("button:has-text('Übersicht Sonstige Mitarbeit')");
  ok(await p.locator(".tbl thead th",{hasText:"Stör."}).count()===1,"Übersicht mit Spalte Störungen");
  await p.locator(".tbl tbody tr",{hasText:"DEMO-01"}).click();if(!await p.evaluate(()=>SHOW))await p.click(".card button:has-text('Noten zeigen') >> nth=0");
  ok(await p.locator(".obsl li",{hasText:"Heftkontrolle Test"}).filter({hasText:"gesondert"}).count()===1,"Kürzel-Seite zeigt gesonderte Leistung");
  await p.click("button:has-text('Noten verbergen') >> nth=0");
  ok(await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe"),x={id:"zzasv1",gid:g.id,sid:g.members[0],m:"stoer",v:"-",d:today(),t:"",upd:Date.now()};
    IMP={d:{groups:[],sus:[],obs:[],att:[],ka:[],asv:[x,{...x,id:"zzasv2",m:"böse"}].filter(okAsv),rl:[],del:[]},settings:false};applyImport();return db.asv.some(a=>a.id==="zzasv1")&&!db.asv.some(a=>a.id==="zzasv2")}),"Sicherung laden übernimmt Störungen, prüft sie vorher");
  // 0.4.1 Rücklauf-Listen: anlegen, abhaken, Teilbetrag, Summe, Heute-Hinweis, abschließen
  await nav("Heute");ok(await p.locator(".rlrow",{hasText:"Wandertag (fiktiv)"}).count()===1,"Heute zeigt offene Rückläufe");
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();await p.click("button:has-text('Rückläufe')");
  await p.click("button:has-text('+ Rücklauf-Liste')");await p.fill("#rdt","Elternbrief Ausflug");await p.click(".pick button:text-is('Geld')");await p.click("button:has-text('Anlegen')");
  ok(await p.locator(".toast",{hasText:"Betrag"}).count()===1,"Geld ohne Betrag wird abgelehnt");
  await p.fill("#rdb","12,50");await p.click("button:has-text('Anlegen')");
  ok(await p.locator("h1",{hasText:"Elternbrief Ausflug"}).count()===1&&await p.evaluate(()=>db.rl.some(a=>a.t==="Elternbrief Ausflug"&&a.ct===1250&&a.art==="g")),"Geld-Liste mit 12,50 € angelegt");
  ok(await p.locator("text=Fehlt noch: 8 von 8").count()===1&&await p.locator("text=0,00 €").count()>0,"anfangs fehlen alle");
  await p.locator(".obsl li",{hasText:"DEMO-01"}).locator("button",{hasText:"erledigt"}).click();
  await p.locator(".obsl li",{hasText:"DEMO-02"}).locator("button",{hasText:"Teilbetrag"}).click();await dlgIn("5");
  ok(await p.locator("text=Fehlt noch: 7 von 8").count()===1&&await p.locator("text=Eingesammelt: 17,50 €").count()===1,"abhaken und Teilbetrag, Summe stimmt");
  await p.locator(".obsl li",{hasText:"DEMO-01"}).locator("button",{hasText:"erledigt"}).click();ok(await p.locator("text=Fehlt noch: 8 von 8").count()===1,"nochmal tippen macht es wieder offen");
  ok(await p.evaluate(()=>!okRl({id:"r1",gid:"g1",t:"x",art:"u",aus:"2026-11-05",ct:100,r:{},upd:1})&&!okRl({id:"r1",gid:"g1",t:"x",art:"g",aus:"2026-11-05",ct:100,r:{s1:{st:"teil",pc:100}},upd:1})&&okRl({id:"r1",gid:"g1",t:"x",art:"g",aus:"2026-11-05",ct:100,r:{s1:{st:"teil",pc:50}},upd:1})&&parseEur("12,5")===1250&&isNaN(parseEur("abc"))),"okRl und parseEur prüfen Fremddaten");
  await p.click("button:has-text('Liste abschließen')");await dlgBtn("Abschließen");
  ok(await p.evaluate(()=>!!db.rl.find(a=>a.t==="Elternbrief Ausflug").arch)&&await p.locator("button",{hasText:"Teilbetrag"}).count()===0,"Liste abgeschlossen und nur lesbar");
  // Namen: getrennt, verschlüsselt, nicht in der Sicherung
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();
  await p.click("button:has-text('Namen eintragen')");await p.locator("input[aria-label='Name zu DEMO-01']").fill("Fiktiv Testname");
  await p.click("button:has-text('Namen speichern')");ok(await p.locator(".nm:has-text('Fiktiv Testname')").count()===1,"Name wird beim Kürzel angezeigt");
  await p.waitForTimeout(300);
  ok(await p.evaluate(async()=>{const n=localStorage.getItem("somi-beta-namen"),m=await idbGet(KEY);return !!n&&n.includes('"somiEnc":1')&&!n.includes("Testname")&&!m.includes("Testname")&&!JSON.stringify(db).includes("Testname")}),"Namen getrennt und verschlüsselt gespeichert");
  await nav("Heute");await p.click(".hrow:has-text('DEMO Mathe') >> button:has-text('Runde')");
  await p.click(".erhd button:has-text('Namen aus')");ok(await p.locator(".nm").count()===0,"Namen verbergen");await p.click(".erhd button:has-text('Namen an')");
  await p.reload();for(const d of "2468")await p.click(`#lock .keys button:text-is("${d}")`);await p.waitForSelector("#lock",{state:"detached"});
  ok(await p.evaluate(()=>NAMES[db.sus.find(s=>s.code==="DEMO-01").id]==="Fiktiv Testname"),"Namen nach Entsperren wieder da");
  await sub("Sperre und Daten");
  const [dn]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('Namensliste sichern')")]);
  const nf=path.join(require("os").tmpdir(),"somi-namen-test.json");await dn.saveAs(nf);
  ok(JSON.parse(fs.readFileSync(nf,"utf8")).art==="namen"&&!fs.readFileSync(nf,"utf8").includes("Testname"),"Namensliste als verschlüsselte Datei");
  // Klassenlisten (ab 0.4.9): Liste einfügen, Namen landen verschlüsselt in der Namensliste, Kurs aus Klassenlisten wählen
  await nav("Lerngruppen");await p.click("button:has-text('+ Klassenliste')");await p.fill("#klcls","9z");
  await p.fill("#kltxt","Fiktiv Eins\nFiv\n9Z-07\n\nFiktiv Eins\n");await p.click("button:has-text('Anlegen')");
  ok(await p.locator("h1",{hasText:"Klasse 9Z"}).count()===1&&await p.evaluate(()=>{const k=db.sus.filter(s=>s.cls==="9Z").map(s=>s.code).sort().join();return k==="9Z-01,9Z-02,9Z-07"&&db.sus.filter(s=>s.cls==="9Z").every(s=>s.kl)}),"Klassenliste 9Z mit 3 Kürzeln (doppelte Zeile übersprungen)");
  ok(await p.evaluate(()=>NAMES[db.sus.find(s=>s.code==="9Z-01").id]==="Fiktiv Eins"&&!JSON.stringify(db).includes("Fiktiv Eins")),"Namen aus der Liste nur in der Namensliste");
  await p.click("button:has-text('+ Weitere Kinder einfügen')");await p.fill("#kltxt","Fiktiv Drei");await p.click("button:has-text('Hinzufügen')");
  ok(await p.locator(".nm",{hasText:"Fiktiv Drei"}).count()===1&&await p.evaluate(()=>NAMES[db.sus.find(s=>s.code==="9Z-03").id]==="Fiktiv Drei"),"weitere Kinder einfügen");
  await nav("Lerngruppen");await p.click("text=+ Lerngruppe");await p.fill("#gcls","9");await p.click("button:has-text('G-Kurs')");await p.click("button:has-text('Anlegen')");
  await p.click("button:has-text('Aus Klassenlisten wählen')");
  ok(await p.locator(".cele b",{hasText:"Klasse 9Z"}).count()===1&&await p.locator(".cele b",{hasText:"Klasse DEMO"}).count()===0&&await p.locator(".cele input:checked").count()===0,"Auswahl nach Klassen, nichts vorausgewählt, keine Beispielkinder");
  await p.locator(".cele label",{hasText:"9Z-01"}).click();await p.locator(".cele label",{hasText:"9Z-07"}).click();await dlgBtn("Übernehmen");
  ok(await p.locator(".card.tap .code").count()===2,"zwei Kinder in den Kurs übernommen");
  await p.click("text=Lerngruppe archivieren");await dlgBtn("Archivieren");await p.click("button:text-is('Löschen')");await dlgBtn("Endgültig löschen");await dlgBtn("Ja, löschen");
  ok(await p.evaluate(()=>db.sus.filter(s=>s.cls==="9Z").length===4),"Kurs gelöscht, Klassenliste bleibt");
  // Schuljahreswechsel (ab 0.4.10): Klasse versetzen, alte Lerngruppen archivieren
  await p.locator(".card.tap",{hasText:"Klasse 9Z"}).click();await p.click("button:has-text('Klasse versetzen')");
  ok(await p.inputValue("#dlgIn")==="10Z","Vorschlag nächste Klasse 10Z");await dlgBtn("Versetzen");
  ok(await p.locator("h1",{hasText:"Klasse 10Z"}).count()===1&&await p.evaluate(()=>db.sus.filter(s=>s.cls==="10Z").map(s=>s.code).sort().join()==="10Z-01,10Z-02,10Z-03,10Z-07"&&NAMES[db.sus.find(s=>s.code==="10Z-01").id]==="Fiktiv Eins"),"Klasse versetzt, Kürzel und Namen passen");
  await p.evaluate(()=>{const g=touch({id:uid(),fach:"Mathe",cls:"5A",kurs:"-",sy:"2020/21",members:[],arch:null});db.groups.push(g);save()});
  await nav("Heute");await nav("Lerngruppen");ok(await p.locator("text=aus einem früheren Schuljahr noch aktiv").count()===1,"Hinweis auf alte Lerngruppen");
  await p.click("button:has-text('Alle 1 archivieren')");await dlgBtn("Archivieren");
  ok(await p.evaluate(()=>!!db.groups.find(g=>g.sy==="2020/21").arch)&&await p.locator("text=aus einem früheren Schuljahr noch aktiv").count()===0,"alte Lerngruppen archiviert");
  await p.locator(".card.tap",{hasText:"Klasse 10Z"}).click();await p.click("button:has-text('Kürzel ohne Lerngruppe löschen')");await dlgBtn("Löschen");
  ok(await p.evaluate(()=>!db.sus.some(s=>s.cls==="9Z")&&!Object.values(NAMES).includes("Fiktiv Eins")&&!db.sus.some(s=>s.cls==="10Z")),"Klassenliste samt Namen gelöscht");
  // 0.5.3 Förderplanziele (LE)
  ok(await p.evaluate(()=>{const s=db.sus.find(x=>x.code==="DEMO-05");return lezOf(s,"Mathe").length===2&&okSus(s)&&!okSus({...s,lez:{Mathe:[1,2]}})&&!okSus({...s,lez:{Bio:[]}})&&!okSus({...s,lez:{Mathe:Array.from({length:5},(_,i)=>({id:"z"+i,t:"x"}))}})}),"okSus prüft Förderplanziele");
  ok(await p.evaluate(()=>!okObs({id:"o1",gid:"g1",sid:"s1",k:"lez",s:"3",d:"2026-11-05",upd:1})&&okObs({id:"o1",gid:"g1",sid:"s1",k:"lez",z:"z1",s:"3",d:"2026-11-05",upd:1})&&!okObs({id:"o1",gid:"g1",sid:"s1",k:"qual",z:"z1",s:"3",d:"2026-11-05",upd:1})),"okObs prüft Ziel-Einträge");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");ER={...erNeu(g.id,"k"),i:4};go({tab:"gruppen",group:g.id,erf:g.id})});
  ok(await p.locator(".seqsus:has-text('DEMO-05')").count()===1&&await p.locator(".mxz").count()===2&&await p.locator(".seqk:has-text('Qualität')").count()===0,"Runde zeigt bei LE die Förderplanziele statt Kriterien");
  {const vp=p.viewportSize();await p.setViewportSize({width:375,height:548});ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),"375×548: Runde mit Zielen ohne Scrollen");await p.setViewportSize(vp)}
  {const n0=await p.evaluate(()=>db.obs.length);await p.locator(".mxz").first().locator("button[data-s='4']").click();
  ok(await p.evaluate(n=>{const o=db.obs.at(-1),s=db.sus.find(x=>x.code==="DEMO-05");return db.obs.length===n+1&&o.k==="lez"&&o.z===s.lez.Mathe[0].id&&o.s==="4"&&okObs(o)},n0),"Ziel-Eintrag gespeichert")}
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");SHOW=true;go({tab:"gruppen",group:g.id,sus:g.members[4]})});
  ok(await p.locator("text=Textbausteine fürs Zeugnis").count()===1&&await p.locator("text=Notenvorschlag").count()>0,"Seite zeigt Ziele, Textbausteine und Notenvorschlag");
  await p.fill("#lezNeu","Uhrzeit ablesen (fiktiv)");await p.click("button:text-is('Hinzufügen')");
  ok(await p.evaluate(()=>lezOf(db.sus.find(x=>x.code==="DEMO-05"),"Mathe").length===3),"Ziel hinzugefügt");
  await p.click("label.swr:has-text('Note im Zeugnis') input");ok(await p.locator("text=Bericht statt Note").count()===1,"ohne Note: Bericht statt Notenvorschlag");
  await p.click("label.swr:has-text('Note im Zeugnis') input");await p.evaluate(()=>{SHOW=false;render();return true});
  // 0.5.4 LE auf Wunsch wie alle anderen bewerten
  await p.click("label.swr:has-text('Nach Förderplanzielen bewerten') input");
  ok(await p.evaluate(()=>{const s=db.sus.find(x=>x.code==="DEMO-05");return s.lezAus?.[0]==="Mathe"&&lezOf(s,"Mathe").length===0&&lezRoh(s,"Mathe").length===3&&okSus(s)&&!okSus({...s,lezAus:["Bio"]})}),"Schalter: LE wie alle anderen, Ziele bleiben");
  ok(await p.locator("#lezNeu").count()===0&&await p.locator("text=Textbausteine fürs Zeugnis").count()===0,"Ziele ausgeblendet");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");ER={...erNeu(g.id,"k"),i:4};go({tab:"gruppen",group:g.id,erf:g.id})});
  ok(await p.locator(".mxz").count()===0&&await p.locator(".seqk:has-text('Qualität')").count()===1,"Runde zeigt bei ausgeschalteten Zielen die Kriterien");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id,sus:g.members[4]})});
  await p.click("label.swr:has-text('Nach Förderplanzielen bewerten') input");ok(await p.evaluate(()=>!db.sus.find(x=>x.code==="DEMO-05").lezAus),"wieder nach Zielen");
  // 0.5.2 PDF pro Kürzel
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Sport");go({tab:"gruppen",group:g.id,sus:g.members[0]})});OVP="all";
  await p.evaluate(()=>{OVP="all";render()});
  {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF erstellen')")]);const pf=path.join(require("os").tmpdir(),"somi-test.pdf");await dl.saveAs(pf);
  const t=fs.readFileSync(pf,"latin1");ok(t.startsWith("%PDF-1.4")&&t.includes("%%EOF")&&t.includes("(DEMO-01)")&&t.includes("Leistungs\xfcbersicht Sport")&&t.includes("Handstand")&&t.includes("Stundenstatus")&&!t.includes("Fiktiv Testname"),"PDF pro Kürzel mit Sport-Einträgen, ohne Namen");
  }
  await p.click("label.swr:has-text('Name ins PDF') input");
  {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF erstellen')")]);const pf=path.join(require("os").tmpdir(),"somi-test2.pdf");await dl.saveAs(pf);
  ok(fs.readFileSync(pf,"latin1").includes("Fiktiv Testname"),"Name nur, wenn eingeschaltet")}
  await p.evaluate(()=>{PDFNM=false;const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id,sus:g.members[2]})});
  {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF erstellen')")]);const pf=path.join(require("os").tmpdir(),"somi-test3.pdf");await dl.saveAs(pf);
  const t=fs.readFileSync(pf,"latin1");ok(t.includes("Klassenarbeiten")&&t.includes("KA 1")&&t.includes("NA gew")&&t.includes("Nachteilsausgleich"),"Mathe-PDF mit Klassenarbeit und NA-Vermerk")}
  // XSS: Kürzel mit HTML wird maskiert
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();
  await p.click("text=+ Schüler:in");await p.fill("#scode",'7<img src=x onerror=alert(1)>');await p.click("button:has-text('Hinzufügen')");
  ok(await p.locator("main img").count()===0&&await p.locator(".toast",{hasText:"keinen Namen"}).count()===1,"Kürzel mit Sonderzeichen werden abgelehnt");
  // 0.5.5 Startseite: Beispielgruppen weg, sobald eigene da sind; 6 Gruppen + 1 Rücklauf passen ohne Scrollen aufs iPhone SE
  await p.evaluate(()=>{const dm=db.groups.find(g=>g.demo&&g.fach==="Mathe");for(const [f,c] of [["Mathe","5A"],["Mathe","7B"],["Mathe","9A"],["Sport","6C"],["Sport","8D"],["Mathe","10E"]])db.groups.push(touch({id:"t"+c,fach:f,cls:c,kurs:"-",sy:syNow(),members:c==="7B"?dm.members.slice():[],arch:null}));
    db.rl.filter(a=>!a.arch).forEach(a=>a.arch=today());db.rl.push(touch({id:"trl",gid:"t7B",t:"Fiktiv: Ausflug",art:"z",aus:today(),ct:0,r:{},arch:null}));db.lastBackup=Date.now();save()});
  await nav("Heute");ok(await p.locator(".hrow").count()===6&&await p.locator(".hrow:has-text('DEMO')").count()===0,"Heute: nur eigene Gruppen, Beispiele ausgeblendet");
  {const vp=p.viewportSize();await p.setViewportSize({width:375,height:548});
  ok(await p.evaluate(()=>[...document.querySelectorAll("#app > *")].pop().getBoundingClientRect().bottom<=document.querySelector("nav").getBoundingClientRect().top),"375×548: Heute mit 6 Gruppen und Rücklauf ohne Scrollen");await p.setViewportSize(vp)}
  await p.evaluate(()=>{db.groups=db.groups.filter(g=>!g.id.startsWith("t"));db.rl=db.rl.filter(a=>a.id!=="trl");save()});
  // 0.5.9 Fehlerpaket
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");SHOW=true;go({tab:"gruppen",group:g.id,ov:g.id})});
  ok(await p.locator("text=${").count()===0&&await p.locator("text=Klassenarbeiten 60 %").count()>0,"Übersicht: Gewichtung lesbar, kein Platzhalter");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Sport");HIST=[];go({tab:"gruppen",group:g.id});go({tab:"gruppen",group:g.id,ov:g.id});go({tab:"gruppen",group:g.id,ov:g.id,att:true});back()});
  ok(await p.evaluate(()=>!!view.ov&&!view.att),"Zurück aus Stundenstatus-Übersicht führt zur Übersicht");
  ok(await p.evaluate(()=>!nameIn("Tafel super erklärt")&&!nameIn("Handstand")&&nameIn("hilft testname beim Aufbau")),"Namens-Warnung nur bei Wörtern aus der Namensliste");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");ER=erNeu(g.id,"e");go({tab:"gruppen",group:g.id,erf:g.id})});
  await p.locator(".tile[aria-label='DEMO-05']").click();
  ok(await p.locator(".mxz").count()>0&&await p.locator(".seqsus:has-text('DEMO-05')").count()===1,"Einzeln: LE mit Zielen führt zur Zielbewertung");
  await p.evaluate(()=>{db.fs="xl";applyTheme();render()});
  ok(await p.evaluate(()=>!document.documentElement.dataset.fs&&[...document.querySelectorAll(".mx button[data-s]")].every(b=>b.getBoundingClientRect().height>=40)),"Erfassen bleibt bei sehr großer Schrift bedienbar");
  await p.evaluate(()=>{back();render()});ok(await p.evaluate(()=>document.documentElement.dataset.fs==="xl"),"sonst gilt die große Schrift");
  await p.evaluate(()=>{db.fs="m";applyTheme();render()});
  // 0.5.10 Speicher, Quarantäne, Sperre
  await p.evaluate(()=>{db.obs.push({id:"kaputt1",gid:"x",sid:"y",k:"gibtsnicht",s:"3",d:"2026-11-13",upd:1});migrate();save()});
  ok(await p.evaluate(()=>db.quar?.length===1&&!db.obs.some(o=>o.id==="kaputt1")),"Beschädigter Eintrag wird zurückgelegt, nicht gelöscht");
  await sub("Sperre und Daten");ok(await p.locator("text=zurückgelegt").count()>0&&await p.locator("text=Datenmenge").count()===1,"Einstellungen zeigen Datenmenge und Zurückgelegtes");
  await p.evaluate(()=>{db.quar=[];delete db.quar;save()});
  await p.evaluate(()=>lockNow());
  ok(await p.evaluate(()=>LKEY===null&&WIPED&&db.groups.length===0&&!Object.keys(NAMES).length),"Gesperrt: Schlüssel, Noten und Namen nicht im Arbeitsspeicher");
  await p.click("#lock button:has-text('Vergessen?')");await dlgIn("nein");
  ok(await p.evaluate(()=>WIPED)&&await p.locator(".toast",{hasText:"Nichts gelöscht"}).count()===1,"Vergessen? löscht nur mit LÖSCHEN");
  for(const d of "2468")await p.click(`#lock .keys button:text-is("${d}")`);await p.waitForSelector("#lock",{state:"detached"});
  ok(await p.evaluate(()=>!WIPED&&db.groups.length>0&&Object.keys(NAMES).length>0),"Nach Entsperren alles wieder da");
  {const c3=await b.newContext(),p3=await c3.newPage();await p3.goto("http://localhost:8765/beta/");await p3.waitForSelector("h1");
  await p3.evaluate(()=>{localStorage.setItem("somi-beta",JSON.stringify({v:1,sus:[],groups:[{id:"altg1",fach:"Mathe",cls:"5A",kurs:"-",sy:syNow(),members:[],arch:null,upd:1}],obs:[],att:[],ka:[],asv:[],rl:[],del:[]}))});
  await p3.evaluate(()=>idbSet(KEY,null));await p3.reload();await p3.waitForSelector("h1");
  ok(await p3.evaluate(async()=>db.groups.some(g=>g.id==="altg1")&&localStorage.getItem("somi-beta")===null&&(await idbGet(KEY)).includes("altg1")),"Alte Daten aus localStorage werden umgezogen");await c3.close()}
  // 0.5.11 Oberfläche
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");NSHOW=false;SHOW=false;ER=erNeu(g.id,"e");go({tab:"gruppen",group:g.id,erf:g.id})});
  ok(await p.locator(".tiles.kz .tile[aria-label='DEMO-01'] .code").innerText()==="01","Einzeln: Kacheln zeigen nur die Nummer");
  ok(await p.locator(".pad.st.sto button[aria-label='Massive Störung']").count()===1,"Einzeln: Störung in der Stufenzeile");
  ok(await p.evaluate(()=>!SHOW&&[...document.querySelectorAll(".pad.st .nt")].length===0),"Sichtschutz: keine Notenwerte auf den Knöpfen");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");ER=erNeu(g.id,"k");render()});
  ok(await p.evaluate(()=>[...document.querySelectorAll(".mx button[data-s]")].slice(0,4).map(b=>b.innerText).join(" ")==="++ + o −"),"Runde zeigt bei verborgenen Noten Stufenzeichen");
  await p.evaluate(()=>{SHOW=true;render()});ok(await p.evaluate(()=>document.querySelector(".mx button[data-s='3']").innerText==="2"),"Noten zeigen: Notenwerte");await p.evaluate(()=>{SHOW=false;NSHOW=true;render()});
  {const vp=p.viewportSize();await p.setViewportSize({width:820,height:1180});ok(await p.locator(".jump button").count()===8&&await p.evaluate(()=>document.querySelector(".mx button[data-s]").getBoundingClientRect().height>=80),"iPad: größere Knöpfe und Sprungleiste");
  await p.locator(".jump button").nth(3).click();ok(await p.evaluate(()=>ER.i===3),"Sprungleiste springt");await p.setViewportSize(vp)}
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id})});
  ok(await p.locator(".gsec h2",{hasText:"Erfassen"}).count()===1&&await p.locator(".gsec h2",{hasText:"Kinder"}).count()===1&&await p.locator(".kgrid .card.tap").count()===8,"Gruppen-Seite in Abschnitten");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id,ov:g.id})});
  {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF der Lerngruppe erstellen')")]);const pf=path.join(require("os").tmpdir(),"somi-gruppe.pdf");await dl.saveAs(pf);
  const t=fs.readFileSync(pf,"latin1");ok(t.startsWith("%PDF-1.4")&&t.includes("Notenliste DEMO Mathe")&&t.includes("(DEMO-08)")&&!t.includes("Fiktiv Testname"),"PDF der Lerngruppe ohne Namen")}
  await nav("Einstellungen");ok(await p.locator(".card.tap",{hasText:"Sperre und Daten"}).count()===1&&await p.locator("text=Sicherung speichern").count()===0,"Einstellungen mit Unterseiten");
  // 0.5.13: Runde nach „Neustart“ fortsetzen, ein Zeitraum überall, Sperre leert die Ansicht, Dialoge, Punkte verdeckt
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");ER=erNeu(g.id,"k");ER.fresh=1;go({tab:"heute",group:g.id,erf:g.id})});
  {const r=await p.evaluate(()=>{const b=document.querySelector(".mxw .pad button[data-s='3']");const sid=seqCur().id,k=b.dataset.k;b.click();return {sid,k,i:ER.i}});
  await p.click("button:has-text('Weiter ›')");const n0=await p.evaluate(()=>db.obs.length);
  const x=await p.evaluate(({sid,k})=>{const g=groupById(ER.gid);ER=erNeu(g.id,"k");render();return {i:ER.i,hat:!!ER.run[sid]?.[k]}},r);
  ok(x.hat&&x.i>r.i,"Runde wird nach Neustart mit den heutigen Einträgen fortgesetzt");
  await p.evaluate(({i})=>{ER.i=i;render()},r);ok(await p.locator(`.mxw .pad button.cur[data-k='${r.k}'][data-s='3']`).count()===1,"Fortgesetzte Runde zeigt die getippte Stufe");
  await p.click(`.mxw .pad button[data-k='${r.k}'][data-s='2']`);ok(await p.evaluate(()=>db.obs.length)===n0,"Erneutes Tippen ersetzt statt zu verdoppeln")}
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");OVP="ab";OVD="2999-01-01";go({tab:"gruppen",group:g.id,sus:g.members[0]})});
  ok(await p.locator("text=Keine Einträge in diesem Zeitraum").count()===1&&await p.locator(".pick.p4 button.on",{hasText:"Ab"}).count()>=1,"Kürzel-Seite rechnet mit dem gewählten Zeitraum");
  await p.evaluate(()=>{OVP="hj";render()});ok(await p.locator("text=Keine Einträge in diesem Zeitraum").count()===0,"Zeitraum Halbjahr zeigt Einträge");
  {const q=p.evaluate(()=>askText("Test","x"));await p.waitForSelector(".cele #dlgIn");await p.fill("#dlgIn","abc");await p.mouse.click(3,3);ok(await p.locator(".cele #dlgIn").count()===1,"Dialog mit Textfeld bleibt bei Tipp daneben offen");
  await p.keyboard.press("Escape");ok(await q===null&&await p.locator(".cele").count()===0,"Escape schließt den Dialog")}
  if(await p.evaluate(()=>!!db.lock&&!!LKEY)){await p.evaluate(()=>{SHOW=true;render();lockNow()});
    ok(await p.evaluate(()=>document.querySelector("#app").innerHTML===""&&SHOW===false),"Sperre leert die Ansicht und schaltet den Sichtschutz ein");
    for(const d of "2468")await p.click(`#lock .keys button:text-is("${d}")`);await p.waitForSelector("#lock",{state:"detached"});ok(await p.evaluate(()=>document.querySelector("#app").innerHTML.length>50),"Nach dem Entsperren ist die Ansicht wieder da")}
  else ok(false,"Sperre für den Test nicht aktiv");
  await p.evaluate(()=>{const a=db.ka.find(a=>a.demo&&!a.k),g=groupById(a.gid),i=kaMs(a,g).findIndex(s=>a.r[s.id]?.p!=null);SHOW=false;KE={kid:a.id,i,rg:0};go({tab:"gruppen",group:a.gid,ka:a.gid,kad:a.id,kae:true})});
  ok(await p.locator("#kp.msk").count()===1,"Punkte sind bei Sichtschutz verdeckt");await p.click(".kpad button:text-is('7')");ok(await p.evaluate(()=>document.querySelector("#kp").value==="7"&&!document.querySelector("#kp").classList.contains("msk")),"Tippen ersetzt verdeckte Punkte");
  await p.evaluate(()=>back());
  // 0.6.1: Stunden-Übersicht und Auswertung von Überprüfungen
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Mathe"}).click();await p.click(".gbtn button:text-is('Stunden')");
  ok(await p.locator("h1",{hasText:"Stunden"}).count()===1&&await p.locator(".card.std").count()>0,"Lerngruppe → Stunden: Liste der Tage");
  await p.evaluate(()=>{OVP="all";render()});await p.locator(".card.std").first().click();
  ok(await p.locator(".tbl tbody tr").count()>0&&await p.locator("text=Nur zum Ansehen").count()===1,"Stunde: Tabelle Kürzel × Kriterien, nur ansehen");
  ok(await p.evaluate(()=>!SHOW&&[...document.querySelectorAll(".tbl tbody td.num")].every(td=>!/[+o−]/.test(td.innerText.replace(/●/g,"")))),"Stunde: Stufen hinter dem Sichtschutz");
  {const g=await p.evaluate(()=>{const g=db.groups.find(x=>x.demo&&x.fach==="Sport");const s=g.members[0],d=today();db.att=db.att.filter(a=>!(a.gid===g.id&&a.d===d));db.att.push(touch({id:uid(),gid:g.id,sid:s,d,st:"ohne",np:true,demo:true}));save();go({tab:"gruppen",group:g.id,std:g.id,stdd:d});return g.id});
   ok(await p.locator(".card:has-text('Stundenstatus')",{hasText:"1 o. Sachen"}).count()===1&&await p.locator("text=ohne Schulplaner").count()>0,"Sport-Stunde: Status und ohne Schulplaner")}
  await p.evaluate(()=>{const g=db.groups.find(x=>x.demo&&x.fach==="Mathe");ER=erNeu(g.id,"k");ER.ks=["qual"];ER.i=999;go({tab:"heute",group:g.id,erf:g.id})});
  await p.click(".seqdone button:has-text('Zusammenfassung')");ok(await p.evaluate(()=>view.stdd===today())&&await p.locator("h1").count()===1,"Runde fertig → Zusammenfassung der heutigen Stunde");
  await p.evaluate(()=>{const a=db.ka.find(a=>a.demo&&!a.k);KE={kid:a.id,i:0,rg:0};SHOW=true;go({tab:"gruppen",group:a.gid,ka:a.gid,kad:a.id})});
  ok(await p.locator(".card:has-text('Auswertung')",{hasText:"Note 5 oder 6"}).count()===1&&await p.locator("text=Beste Note").count()===1,"Klassenarbeit: Auswertung mit Spanne und Anteil 5/6");
  {const [dl]=await Promise.all([p.waitForEvent("download"),p.click(".card:has-text('Notenspiegel, Auswertung') button:has-text('PDF erstellen')")]);const f=await dl.path(),buf=fs.readFileSync(f).toString("latin1");
   ok(buf.startsWith("%PDF-1.4")&&buf.includes("Notenspiegel")&&!/Max|Muster/.test(buf),"PDF der Klassenarbeit")}
  await p.evaluate(()=>{const g=db.groups.find(x=>x.demo&&x.fach==="Sport"),ms=g.members,a=touch({id:uid(),gid:g.id,t:"Test fiktiv",d:today(),k:"pue",b:"mot",art:"Sonstiges",r:{},rg:{},demo:true});ms.slice(0,4).forEach((id,i)=>{a.r[id]={n:["2","3","5","6"][i]};a.rg[id]=i<2?1:2});db.ka.push(a);save();KE={kid:a.id,i:0,rg:0};go({tab:"gruppen",group:g.id,ka:g.id,plm:true,kad:a.id})});
  ok(await p.locator(".card:has-text('Auswertung') tbody tr").count()===2&&await p.locator(".card:has-text('Auswertung') td",{hasText:"2,5"}).count()===1,"Punktuelle Überprüfung: Schnitt je Gruppe");
  ok(await p.locator("text=Mehr als ein Drittel").count()===0,"Drittel-Hinweis nur bei Klassenarbeiten Mathe");
  await p.evaluate(()=>{db.ka=db.ka.filter(a=>a.t!=="Test fiktiv");SHOW=false;save();go({tab:"heute"})});
  // 0.6.2: praktische Prüfung Sport mit eigenen Kriterien und Gewicht
  await nav("Lerngruppen");await p.locator(".card.tap",{hasText:"DEMO Sport"}).click();await p.click(".gbtn button:has-text('Praktische Prüfungen')");
  await p.click("button:has-text('+ Praktische Prüfung')");await p.fill("#kdt","Bodenturnen fiktiv");await p.fill("#ppt0","Technik");
  await p.locator(".ppk").first().locator("button:text-is('2×')").click();await p.click("button:has-text('+ Kriterium')");await p.fill("#ppt1","Haltung");await p.click("button:has-text('Anlegen')");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Bodenturnen fiktiv");return a&&a.pk.length===2&&a.pk[0].w===2&&a.pk[1].w===1&&!a.max&&okKa(a)}),"Praktische Prüfung mit 2 Kriterien und Gewicht angelegt");
  for(const [w,h] of [[375,548],[390,664]]){await p.setViewportSize({width:w,height:h});ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.querySelector(".padwrap").getBoundingClientRect().bottom<=innerHeight),`${w}×${h}: Bewerten passt ohne Scrollen`)}
  await p.click("button[data-s='4'] >> nth=0");ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Bodenturnen fiktiv");return Object.keys(a.r).length===1&&kaNote(a,Object.keys(a.r)[0])===null}),"Note erst, wenn alle Kriterien bewertet sind");
  await p.click("button[data-s='2'] >> nth=1");ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Bodenturnen fiktiv"),id=Object.keys(a.r)[0];return kaNote(a,id)===noteOf((2*stw()["4"]+stw()["2"])/3)}),"Note = gewichteter Schnitt der Stufen");
  await p.click("button:has-text('Weiter ›')");await p.click("button:text-is('fehlt')");
  ok(await p.evaluate(()=>{const g=db.groups.find(x=>x.demo&&x.fach==="Sport");return kaOf(g.id).some(a=>a.pk)&&kaw("Sport")===30}),"zählt im Gesamtvorschlag, Anteil Sport 30 %");
  await p.evaluate(()=>back());ok(await p.locator(".tbl th",{hasText:"Technik"}).count()===1&&await p.locator("text=Technik 2× · Haltung 1×").count()===1,"Übersicht zeigt Kriterien und Gewicht");
  // 0.6.3: Gruppen (Riegen) auch bei praktischen Prüfungen
  await p.click(".rgbar button:text-is('Einteilen')");await p.locator(".rgr").nth(0).locator("button:text-is('1')").click();await p.locator(".rgr").nth(1).locator("button:text-is('2')").click();await p.click(".card button:text-is('Fertig')");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Bodenturnen fiktiv");return rgUsed(a).join()==="1,2"&&okKa(a)}),"Praktische Prüfung: Gruppen einteilen");
  await p.click(".rgbar button:has-text('Gr. 2')");await p.click("button:has-text('Bewerten eintragen')");
  for(const [w,h] of [[375,548]]){await p.setViewportSize({width:w,height:h});ok(await p.evaluate(()=>KE.rg===2&&document.documentElement.scrollHeight<=innerHeight&&!!document.querySelector(".rgbar")),`${w}×${h}: Bewerten nach Gruppe passt ohne Scrollen`)}
  await p.setViewportSize({width:1280,height:900});await p.evaluate(()=>back());
  await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Bodenturnen fiktiv");SHOW=true;render()});ok(await p.locator(".card:has-text('Auswertung') th",{hasText:"Gruppe"}).count()===1,"Auswertung mit Schnitt je Gruppe");
  await p.evaluate(()=>{SHOW=false;const g=db.groups.find(x=>x.demo&&x.fach==="Sport");KD={t:"Zweite fiktiv",d:today(),pk:[{id:uid(),t:"Technik",w:1}]};go({tab:"gruppen",group:g.id,ka:g.id})});await p.click("button:has-text('Anlegen')");
  ok(await p.evaluate(()=>{const a=db.ka.find(a=>a.t==="Zweite fiktiv");return a&&rgUsed(a).join()==="1,2"}),"Neue Prüfung übernimmt die Gruppen der letzten");
  await p.evaluate(()=>{db.ka=db.ka.filter(a=>a.t!=="Bodenturnen fiktiv"&&a.t!=="Zweite fiktiv");save();go({tab:"heute"})});await p.setViewportSize({width:1280,height:900});
  // 0.6.0: neues Aussehen
  ok(await p.evaluate(()=>{const c=document.createElement("div");c.className="card";document.body.appendChild(c);const b=document.createElement("button");b.className="btn";c.appendChild(b);const r=getComputedStyle(c).borderTopColor==="rgba(0, 0, 0, 0)"&&getComputedStyle(b).borderTopColor==="rgba(0, 0, 0, 0)";c.remove();return r}),"Karten und Knöpfe ohne Rahmen");
  {await p.setViewportSize({width:390,height:700});const q=p.evaluate(()=>ask("Test?"));await p.waitForSelector(".cele.sheet");
   ok(await p.evaluate(()=>{const x=document.querySelector(".cele.sheet .box").getBoundingClientRect();return x.bottom>=innerHeight-1&&x.width>=innerWidth-1}),"Rückfrage ohne Textfeld kommt auf dem Handy von unten");await p.keyboard.press("Escape");await q;
   const q2=p.evaluate(()=>askText("Test","x"));await p.waitForSelector(".cele input");ok(await p.locator(".cele.sheet").count()===0,"Fenster mit Textfeld bleibt in der Mitte");await p.keyboard.press("Escape");await q2}
  // 0.6.3: Alte Noten einfügen (fiktive Tabelle wie Nicks Excel: Vorname, Datumsspalten mit Leerspalten, Heft, KA mit Tendenzspalte, Notenspiegel darunter)
  await p.setViewportSize({width:390,height:664});
  {const gid=await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id});return g.id});
   await p.click("button:has-text('Alte Noten einfügen')");ok(await p.locator("h1",{hasText:"Alte Noten einfügen"}).count()===1,"Alte Noten: Seite öffnet");
   const n0=await p.evaluate(()=>({o:db.obs.length,k:db.ka.length}));
   const T=["Vorname\t15.09.\t\t17.09.\tStudientag\tHeft\tKA\t\tNotenspiegel","Aa\t2\t\t3\tx\t1\t3\tp\t1","Bb\tf\t\t2\tx\t?\t4\tm\t2","Cc\t1\t\tVertretung\t\t2\tf\t\t3","","\t1\t2\t3","15\t14\t13\t12"].join("\n");
   await p.fill("#altt",T);await p.click("button:has-text('Weiter')");
   ok(await p.evaluate(()=>ALT.rows.length===3&&ALT.mode==="ord"&&ALT.asg.every(Boolean)),"Alte Noten: 3 Zeilen, Zuordnung nach Reihenfolge, Notenspiegel unten ignoriert");
   ok(await p.evaluate(()=>{const c=ALT.cols,t=Object.fromEntries(c.map(x=>[x.h,x.typ]));return t["15.09."]==="imp"&&t["17.09."]==="imp"&&t["Studientag"]==="rl"&&t["Heft"]==="port"&&t["KA"]==="ka"&&t["Notenspiegel"]==="skip"&&c.find(x=>x.h==="KA").tj!=null&&c.find(x=>x.h==="15.09.").d.endsWith("-09-15")}),"Alte Noten: Arten, Datum und Tendenzspalte erkannt");
   ok(await p.evaluate(()=>ALT.cm.f==="abw"&&ALT.cm.x===""&&ALT.cm["?"]==="abw"),"Alte Noten: f und ? = gefehlt, x wird ignoriert");
   ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Alte Noten: kein seitliches Überlaufen auf dem iPhone");
   await p.click("button:has-text('Kontrolle ›')");
   ok(await p.locator("b",{hasText:"5. Kontrolle"}).count()===1&&await p.evaluate(()=>db.obs.filter(o=>o.k==="imp").length===0),"Kontrolle: Ansicht vor dem Speichern, noch nichts gespeichert");
   await p.evaluate(()=>{SHOW=true;render()});
   ok(await p.evaluate(()=>{const t=document.querySelector(".tbl");const r=[...t.querySelectorAll("tbody tr")];return r.length===3&&t.querySelectorAll("thead th").length===6&&r[0].innerText.includes("3+")&&r[1].innerText.includes("fehlt")}),"Kontrolle: Kürzel × Spalten mit Note, Tendenz und fehlt");
   ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Kontrolle: kein seitliches Überlaufen auf dem iPhone");
   await p.evaluate(()=>{SHOW=false;render()});
   await p.click("button:has-text('Übernehmen')");
   ok(await p.evaluate(n0=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe"),ms=msOf(g),o=db.obs.filter(o=>o.k==="imp"&&o.gid===g.id),ka=db.ka.find(a=>a.nn&&a.gid===g.id);
     return db.obs.length===n0.o+4&&o.length===4&&o.every(okObs)&&ka&&okKa(ka)&&kaNote(ka,ms[0].id)==="3+"&&kaNote(ka,ms[1].id)==="4-"&&ka.r[ms[2].id].st==="fehlt"&&db.ka.some(a=>a.k==="port"&&a.r[ms[0].id]?.n==="1"&&a.r[ms[1].id]?.st==="fehlt")&&db.rl.some(a=>a.art==="s"&&a.gid===g.id&&okRl(a)&&a.r[ms[0].id]?.st==="ok"&&a.r[ms[1].id]?.st==="ok"&&!a.r[ms[2].id])},n0),"Alte Noten: Noten, KA mit Tendenz, fehlt, Heft und Studientag übernommen");
   await p.click(".toast.undo button");ok(await p.evaluate(n0=>db.obs.length===n0.o&&db.ka.length===n0.k,n0),"Alte Noten: Rückgängig entfernt alles");
   // Zuordnung über die Namensliste (fiktive Namen nur im Arbeitsspeicher)
   await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe"),ms=msOf(g);window.__N={...NAMES};NAMES[ms[5].id]="Zora Fiktiv";NAMES[ms[2].id]="Zoe Beispiel";ALT=null;go({tab:"gruppen",group:g.id,alt:g.id})});
   await p.fill("#altt","Vorname\t20.09.\nZora\t2\nZoe\t3-\nNiemand\t1");await p.click("button:has-text('Weiter')");
   ok(await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe"),ms=msOf(g);return ALT.mode==="nm"&&ALT.asg[0]===ms[5].id&&ALT.asg[1]===ms[2].id&&ALT.asg[2]===""}),"Alte Noten: Zuordnung über die Namensliste");
   await p.evaluate(()=>{NAMES=window.__N;ALT=null;back()});
   // Sport: Stundenstatus aus f und v
   await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Sport");go({tab:"gruppen",group:g.id,alt:g.id})});
   await p.fill("#altt","Vorname\t17.09.\t21.09.\n01\t2\tv\n02\tf\t1");await p.click("button:has-text('Weiter')");
   ok(await p.evaluate(()=>ALT.mode==="kz"&&ALT.cm.v==="unf"),"Alte Noten Sport: Nummern erkannt, v = sportunfähig");
   const a0=await p.evaluate(()=>db.att.length);await p.click("button:has-text('Kontrolle ›')");await p.click("button:has-text('Übernehmen')");
   ok(await p.evaluate(a0=>db.att.length===a0+2&&db.att.slice(-2).every(okAtt)&&db.obs.filter(o=>o.k==="imp").length===2,a0),"Alte Noten Sport: Noten und Stundenstatus übernommen");
   // 0.6.3: Notenliste (PDF) mit Einzelnoten und leeren Spalten
   await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id})});
   await p.click("button:has-text('Notenliste (PDF)')");   await p.click("[aria-label='Leere Spalten'] button:text-is('4')");
   const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF der Lerngruppe erstellen')")]);const t=fs.readFileSync(await dl.path(),"latin1");
   ok(t.startsWith("%PDF-1.4")&&t.includes("Notenliste DEMO Mathe")&&t.includes("(DEMO-01)")&&t.includes("Referat")&&t.includes("Gesamt"),"Notenliste-PDF mit Einzelnoten")}
  await p.setViewportSize({width:1280,height:900});
  // 0.6.6: Studientage abhaken, ohne Scrollen auf dem iPhone, in beiden PDFs
  await p.setViewportSize({width:390,height:664});
  {await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id})});await p.click("button:has-text('+ Studientag')");
   await p.click(".stg button >> nth=0");await p.click(".stg button >> nth=2");
   ok(await p.evaluate(()=>{const a=rlById(view.rld);return a.art==="s"&&okRl(a)&&Object.keys(a.r).length===2}),"Studientag: anlegen und abhaken");
   ok(await p.locator("text=Abgegeben: 2 von 8").count()===1,"Studientag: Stand sichtbar");
   ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth),"Studientag passt ohne Scrollen aufs iPhone");
   ok(await p.evaluate(()=>!document.querySelector(".rlbox")||![...document.querySelectorAll(".rlbox")].some(x=>x.innerText.includes("Studientag"))),"Studientag erscheint nicht als Rücklauf-Hinweis");
   const sid=await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");OVP="all";return [g.id,msOf(g)[0].id]});
   await p.evaluate(([g,s])=>go({tab:"gruppen",group:g,sus:s}),sid);
   {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF erstellen')")]);const t=fs.readFileSync(await dl.path(),"latin1");ok(t.includes("(Studientage)")&&t.includes("(abgegeben)")&&t.includes("(Pr\xe4sentation, Heft, \xdcbung)")&&t.includes("(Referat \\(fiktiv\\))"),"PDF pro Kürzel mit Studientagen und gesonderten Leistungen")}
   await p.evaluate(([g])=>go({tab:"gruppen",group:g,nl:g}),sid);
   {const [dl]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('PDF der Lerngruppe erstellen')")]);const t=fs.readFileSync(await dl.path(),"latin1");ok(t.includes("(Std.)")&&t.includes("MediaBox [0 0 595 842]")&&t.includes("/Count 1 "),"Notenliste auf einer Seite A4 hoch, mit Studientag-Spalte")}
   await p.evaluate(()=>{OVP="hj"})}
  // 0.6.10: Arbeitsorte zuweisen, „klappt nicht“, Hinweis beim nächsten Mal, Orte anpassen, ohne Scrollen aufs iPhone
  {await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");go({tab:"gruppen",group:g.id})});await p.click("button:has-text('Arbeitsorte')");
   ok(await p.evaluate(()=>document.body.classList.contains("erf")&&document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth),"Arbeitsorte passen ohne Scrollen aufs iPhone");
   ok(await p.locator(".aog button >> nth=1").locator(".fr",{hasText:"Fl"}).count()===1,"Arbeitsorte: früheres „klappt nicht“ (Beispiel) auf der Kachel");
   await p.click(".aopk button:text-is('Flur')");await p.click(".aog button >> nth=1");
   ok(await p.locator(".toast",{hasText:"schon einmal nicht geklappt"}).count()===1,"Arbeitsorte: Warnung beim erneuten Zuweisen");
   await p.click(".aopk button:text-is('Bibliothek')");await p.click(".aog button >> nth=2");
   await p.click(".aopk button:has-text('klappt nicht')");await p.click(".aog button >> nth=2");
   ok(await p.evaluate(()=>{const g=groupById(view.ao),a=aoDay(g.id,today()),ms=msOf(g);return okAo(a)&&a.r[ms[1].id].o==="fl"&&!a.r[ms[1].id].x&&a.r[ms[2].id].o==="bib"&&a.r[ms[2].id].x===1&&Object.keys(a.r).length===2}),"Arbeitsorte: zuweisen und „klappt nicht“ gespeichert");
   ok(await p.locator(".aost",{hasText:"2 außerhalb · 1 ✗"}).count()===1,"Arbeitsorte: Stand sichtbar");
   await p.click(".aopk button:text-is('Klasse')");await p.click(".aog button >> nth=1");
   ok(await p.evaluate(()=>{const g=groupById(view.ao),a=aoDay(g.id,today());return !a.r[msOf(g)[1].id]}),"Arbeitsorte: zurück in die Klasse");
   await p.click("button:has-text('Orte anpassen')");await p.fill(".cele [data-k='0']","Gang");await p.uncheck(".cele [data-on='3']");await p.fill(".cele [data-k='6']","Mensa");await dlgBtn("Speichern");
   ok(await p.evaluate(()=>okOrte(db.orte)&&db.orte[0].k==="Gang"&&db.orte[0].id==="fl"&&db.orte[3].aus===true&&db.orte[6].k==="Mensa"&&db.orte[6].a==="Me")&&await p.locator(".aopk button:text-is('Sofa')").count()===0&&await p.locator(".aopk button:text-is('Mensa')").count()===1,"Arbeitsorte: Orte umbenennen, ausschalten, ergänzen");
   await p.evaluate(()=>{const g=groupById(view.ao);NAMES[msOf(g)[2].id]="Testname";NSHOW=true});await p.click(".aobot button:has-text('Übersicht')");ok(await p.locator(".cele [data-d]").count()===2,"Arbeitsorte: Übersicht mit zwei Tagen");ok(await p.locator(".cele",{hasText:"Testname: Bibliothek"}).count()===1,"Arbeitsorte: Übersicht mit Namen und Ort");await p.evaluate(()=>{NAMES={}});await dlgBtn("Schließen");
   const sid=await p.evaluate(()=>{const g=groupById(view.ao);return [g.id,msOf(g)[2].id]});await p.evaluate(([g,s])=>go({tab:"gruppen",group:g,sus:s}),sid);
   ok(await p.locator(".card",{hasText:"Arbeitsorte"}).locator("text=1-mal nicht geklappt").count()===1,"Arbeitsorte auf der Kürzel-Seite")}
  await p.setViewportSize({width:1280,height:900});
  // 0.6.9: differenziertere Rückmeldung (Kriterien-Spalten, Tendenz, Stärken/Entwicklungsfelder)
  {const r=await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe"),s=msOf(g)[1],mk=(k,st,d)=>touch({id:uid(),gid:g.id,sid:s.id,k,s:st,fb:false,d:daysAgo(d),t:""});
     const a=[mk("kont","1",40),mk("kont","1",39),mk("kont","3",2),mk("kont","3",1)],b=[mk("qual","4",40),mk("qual","4",39),mk("qual","2",2),mk("qual","2",1)];
     const rk=rueck([...a,...b]);return {ta:tend(a),tb:tend(b),st:rk.st.join(" "),en:rk.en.join(" ")}});
   ok(r.ta===1&&r.tb===-1,"Tendenz: besser und schwächer erkannt");ok(r.st.startsWith("Qualität")&&r.en.startsWith("Beteiligung")&&r.en.includes("nächstes Ziel"),"Stärken und Entwicklungsfelder aus den Ankertexten")}
  await p.evaluate(()=>{const g=db.groups.find(g=>g.demo&&g.fach==="Mathe");OVP="all";go({tab:"gruppen",group:g.id,ov:g.id})});
  ok(await p.locator(".tbl thead th",{hasText:"Qual."}).count()===1&&await p.locator(".tbl thead th",{hasText:"Bet."}).count()===1,"Übersicht mit Spalten je Kriterium");
  await p.evaluate(()=>{OVP="hj"});
  ok(!errs.length,"keine Fehler in der Konsole"+(errs.length?": "+errs.join(" | "):""));
  for(const w of [390,820,1280]){await p.setViewportSize({width:w,height:900});await nav("Heute");await p.screenshot({path:path.join(require("os").tmpdir(),`somi-${w}.png`),fullPage:true})}
  await b.close();srv.close();console.log("Alle Prüfungen bestanden.")})().catch(e=>{console.error(e.message);process.exit(1)});
