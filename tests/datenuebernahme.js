// Datenübernahme-Test (ab 0.6.12): Daten der bisherigen Hauptversion (aus origin/main) müssen in der neuen Hauptversion
// vollständig erhalten bleiben, ebenso über eine Sicherung. Nur fiktive Beispieldaten.
// Aufruf im Repo-Ordner: node tests/datenuebernahme.js [git-ref der alten Fassung, Standard origin/main]
const {chromium}=require("playwright"),http=require("http"),fs=require("fs"),path=require("path"),os=require("os"),{execSync}=require("child_process");
const root=path.resolve(__dirname,".."),ref=process.argv[2]||"origin/main";
const altDir=fs.mkdtempSync(path.join(os.tmpdir(),"somi-alt-"));
fs.writeFileSync(path.join(altDir,"index.html"),execSync(`git show ${ref}:index.html`,{cwd:root}));
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split("?")[0]);let base=root,rel=u;if(u.startsWith("/alt/")){base=altDir;rel=u.slice(4)}
  let f=path.join(base,rel);if(f.endsWith("/"))f+="index.html";if(!f.startsWith(base)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{"Content-Type":{".html":"text/html",".js":"text/javascript",".png":"image/png"}[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(r)}).listen(8766);
const ok=(c,m)=>{if(!c)throw new Error("FEHLER: "+m);console.log("✓ "+m)};
const LISTEN=["groups","sus","obs","att","ka","asv","rl","ao"];
const snap=(mitEinst)=>`(()=>{const L=${JSON.stringify(LISTEN)}.map(k=>[k,db[k].map(x=>JSON.stringify(x)).sort()]);
  const noten=db.groups.flatMap(g=>g.members.map(sid=>g.id+"/"+sid+":"+vorschlag(db.obs.filter(o=>o.gid===g.id&&o.sid===sid&&!o.fb)))).sort();
  return JSON.stringify({L,noten${mitEinst?",kgw:db.kgw||null,stw:db.stw||null":""}})})()`;
const unlock=async p=>{for(const d of "2468")await p.click(`#lock .keys button:text-is("${d}")`);await p.waitForSelector("#lock",{state:"detached"})};
(async()=>{const b=await chromium.launch(),ctx=await b.newContext({acceptDownloads:true}),p=await ctx.newPage(),errs=[];
  p.on("pageerror",e=>errs.push(e.message));
  const dlgBtn=async t=>{await p.locator(".cele button",{hasText:t}).last().click()};
  const dlgIn=async v=>{await p.fill("#dlgIn",v);await p.press("#dlgIn","Enter")};
  // 1. Alte Hauptversion: Sperre, Beispielklasse als „echte“ Daten, Namensliste, Gewichte
  await p.goto("http://localhost:8766/alt/");await p.waitForSelector("h1");
  const vAlt=await p.evaluate(()=>SOMI_VERSION);
  await p.click("button:has-text('Code für die App-Sperre festlegen')");await p.locator('input.sw').first().check();await dlgIn("2468");await dlgIn("2468");
  await p.waitForSelector("text=SoMi ist jetzt gesperrt und verschlüsselt");await p.click("button:has-text('Fiktive Beispielklasse laden')");
  await p.evaluate(()=>{for(const k of ["groups","sus","obs","att","ka","asv","rl","ao"])for(const x of db[k])delete x.demo;
    const gs=db.groups.find(g=>g.fach==="Sport");gs.members.slice(0,3).forEach((sid,i)=>db.att.push(touch({id:uid(),gid:gs.id,sid,d:daysAgo(2),st:["akt","ohne","abw"][i],...(i===0?{np:true}:{})})));
    db.asv.push(touch({id:uid(),gid:gs.id,sid:gs.members[0],m:"stoer",v:"-",d:daysAgo(2),t:"Fiktiv: Ball weggeschossen"}));
    db.kgw={qual:3,mot:4};db.sus.slice(0,3).forEach((s,i)=>NAMES[s.id]="Fiktiv "+i);saveNames();save()});await p.waitForTimeout(600);
  const alt=await p.evaluate(snap(true)),altN=await p.evaluate(()=>JSON.stringify(NAMES));
  ok(await p.evaluate(()=>db.obs.length>20&&db.obs.some(o=>o.k==="qual")&&db.obs.some(o=>o.k==="mot")&&db.ka.length>0&&db.att.length>0),`Alte Fassung ${vAlt}: Daten mit Qualität, Motorik, Arbeiten, Status angelegt`);
  await p.click("nav >> text=Einstellungen");await p.click(".card.tap:has-text('Sperre und Daten')");await p.click("button:has-text('Sicherung speichern')");
  await dlgIn("geheim123");await dlgIn("geheim123");await dlgBtn("Merken");
  const [dl]=await Promise.all([p.waitForEvent("download"),dlgBtn("Verstanden")]);const file=path.join(os.tmpdir(),"somi-mig-alt.json");await dl.saveAs(file);
  // 2. Neue Hauptversion am selben Gerät: alles da, alte Noten gleich
  await p.goto("http://localhost:8766/");await unlock(p);
  const vNeu=await p.evaluate(()=>SOMI_VERSION);ok(vNeu!==vAlt,`Neue Fassung ${vNeu} geladen`);
  ok(await p.evaluate(snap(true))===alt,"Update: alle Einträge, Gewichte und Notenvorschläge unverändert");
  ok(await p.evaluate(()=>JSON.stringify(NAMES))===altN,"Update: Namensliste unverändert");
  await p.reload();await unlock(p);ok(await p.evaluate(snap(true))===alt,"Nach Neustart weiter alles da");
  // neue Bewertung dazu, alte zählen weiter
  const r=await p.evaluate(()=>{const g=db.groups.find(g=>g.fach==="Mathe"),sid=g.members.find(id=>{const m=noteMean(db.obs.filter(o=>o.gid===g.id&&o.sid===id&&!o.fb));return m&&m>1.5}),a=()=>db.obs.filter(o=>o.gid===g.id&&o.sid===sid&&!o.fb),vor=noteMean(a());
    db.obs.push(touch({id:uid(),gid:g.id,sid,k:"som",s:"4",fb:false,d:today(),t:""}));save();return {vor,nach:noteMean(a()),alt:a().filter(o=>o.k!=="som").length}});
  ok(r.alt>0&&r.nach<r.vor,"Neue Bewertung „Sonstige Mitarbeit“ kommt zu den alten Einträgen dazu");
  await p.evaluate(()=>{const g=db.groups.find(g=>g.fach==="Mathe");go({tab:"gruppen",group:g.id,ov:g.id})});
  ok(await p.locator(".tbl thead th",{hasText:"Qual."}).count()===1&&await p.locator(".tbl thead th",{hasText:"Mitarb."}).count()===1,"Übersicht zeigt alte Kriterien und Sonstige Mitarbeit");
  // 3. Sicherung der alten Fassung in der neuen Fassung auf einem neuen Gerät laden
  const c2=await b.newContext({acceptDownloads:true}),p2=await c2.newPage();p2.on("pageerror",e=>errs.push(e.message));
  await p2.goto("http://localhost:8766/");await p2.waitForSelector("h1");await p2.click("nav >> text=Einstellungen");await p2.click(".card.tap:has-text('Sperre und Daten')");
  await p2.setInputFiles("#imp",file);await p2.fill("#dlgIn","geheim123");await p2.press("#dlgIn","Enter");
  await p2.check("text=Auch Einstellungen übernehmen");await p2.click("button:has-text('Übernehmen')");await p2.waitForTimeout(400);
  ok(await p2.evaluate(snap(true))===alt,"Sicherung der alten Fassung: in der neuen vollständig geladen, Notenvorschläge gleich");
  // 4. Sicherung der neuen Fassung (mit neuer Bewertung) wieder laden
  const neu=await p.evaluate(snap(true));await p.evaluate(()=>go({tab:"profil",sub:"sich"}));
  const [dl2]=await Promise.all([p.waitForEvent("download"),p.click("button:has-text('Sicherung speichern')")]);const file2=path.join(os.tmpdir(),"somi-mig-neu.json");await dl2.saveAs(file2);
  const c3=await b.newContext(),p3=await c3.newPage();p3.on("pageerror",e=>errs.push(e.message));
  await p3.goto("http://localhost:8766/");await p3.waitForSelector("h1");await p3.click("nav >> text=Einstellungen");await p3.click(".card.tap:has-text('Sperre und Daten')");
  await p3.setInputFiles("#imp",file2);await p3.fill("#dlgIn","geheim123");await p3.press("#dlgIn","Enter");
  await p3.check("text=Auch Einstellungen übernehmen");await p3.click("button:has-text('Übernehmen')");await p3.waitForTimeout(400);
  ok(await p3.evaluate(snap(true))===neu,"Sicherung der neuen Fassung: vollständig wieder geladen");
  ok(!errs.length,"keine Fehler"+(errs.length?": "+errs.join(" | "):""));
  await b.close();srv.close();fs.rmSync(altDir,{recursive:true});console.log("Datenübernahme bestanden.")})().catch(e=>{console.error(e.message);process.exit(1)});
