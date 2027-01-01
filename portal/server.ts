import express from "express";
import Database from "better-sqlite3";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { developmentServices } from "./src/services";
import { signPass, ssoSecret } from "./src/sso";
import { aiGateway, allowedModels, availableCredits, grantCredits, issueKey, type Allowance } from "./src/aiGateway";
import { ensurePlan, monthlyTotal, paystack, paystackEnabled, paystackMode, toPesewas, validSignature } from "./src/paystack";
import { cleanAnswer, isAnswered, stepsFor } from "./src/onboarding/questions";

const app = express();
const here=path.dirname(fileURLToPath(import.meta.url));
const dbPath=path.resolve(process.env.DB_PATH||"makarios.db");
const db = new Database(dbPath);
if(process.env.NODE_ENV==="production"&&!process.env.SESSION_SECRET)throw new Error("SESSION_SECRET is required in production");
const secret = process.env.SESSION_SECRET || "development-only-change-me";
const demoMode=process.env.NODE_ENV!=="production"||process.env.DEMO_MODE==="true";
// the raw bytes are kept because Paystack signs them, and a re-serialised body would not match
const portalJson = express.json({ limit: "50kb", verify: (req: any, _res, buf) => { req.rawBody = buf; } });
// the AI gateway reads its own bodies: its prompts carry pictures, far past 50 KB
app.use((req, res, next) => (/^\/(openai|v1)\//.test(req.path) ? next() : portalJson(req, res, next)));
db.exec(`CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);`);
db.exec(`CREATE TABLE IF NOT EXISTS paystack_events (id TEXT PRIMARY KEY, received_at TEXT NOT NULL);`);

const hash = (password:string,email:string) => scryptSync(password,email.toLowerCase(),32).toString("hex");
// Proposed prices in GHS a month. Business stays first: it is the default for sign-up and the plan the admin screen edits.
const planCatalogue=[
  {id:"business",name:"Business",price:699,trialDays:14,active:true,storageGb:50,aiCredits:800,summary:"For a business with staff.",includes:["Everything in Solo","Up to 5 people","Instagram and Messenger","One setup session","One training session","800 AI website credits a month"]},
  {id:"solo",name:"Solo",price:349,trialDays:14,active:true,storageGb:10,aiCredits:300,summary:"For running the business yourself.",includes:["A template for your kind of business","A business website","Quotes, invoices and payments","300 AI website credits a month","One user"]},
  {id:"website",name:"Website",price:149,trialDays:14,active:true,storageGb:2,aiCredits:100,summary:"For getting found online.",includes:["A business website","An enquiry form","Looks right on phones","100 AI website credits a month","One user"]}
];
// Proposed prices in GHS. Offered inside the customer portal, only to the plans listed.
const addOnCatalogue=[
  {id:"storage",name:"Extra storage",description:"10 GB more for photos and records.",price:40,billing:"month",gb:10,max:20,plans:["website","solo","business"]},
  {id:"team",name:"Team access",description:"Up to 3 people can sign in, counting you.",price:250,billing:"month",max:1,plans:["solo"]},
  {id:"setup",name:"Setup help",description:"We set up your workspace with you.",price:300,billing:"once",max:1,plans:["website","solo"]},
  {id:"training",name:"Training session",description:"A guided session on using Makarios.",price:200,billing:"once",max:1,plans:["website","solo"]},
  // billed monthly, but staff have to connect the accounts first, so it also shows up as a request
  {id:"social",name:"Instagram and Messenger",description:"Bring Instagram and Facebook Messenger messages into your inbox, beside WhatsApp and email.",price:120,billing:"month",needsSetup:true,max:1,plans:["solo","business"],includedIn:["business"]},
  // bought as a request: staff mark it done once paid, which adds the credits
  {id:"credits",name:"500 AI credits",description:"More prompts for the website builder. They do not lapse.",price:120,billing:"once",credits:500,max:1,plans:["website","solo","business"]}
];
const schoolData = (name="Ama Studio",owner="Ama Mensah",plan=planCatalogue[1],sample=true) => ({
  school:{name,country:"Ghana",countryCode:"GH",currency:"GHS",city:"Accra",students:sample?426:0,type:"Creative services",plan:plan.name,planId:plan.id,monthlyPrice:plan.price,trialEnds:new Date(Date.now()+plan.trialDays*86400000).toISOString().slice(0,10),domain:"Not connected",workspace:"Preparing",workspaceStatus:"ACTIVE",accountStatus:"ACTIVE",subscriptionStatus:"TRIAL",dataMode:sample?"SAMPLE":"LIVE",metrics:sample?{feesCollected:82,feesAmount:24850,applications:34,parentRequests:5}:{feesCollected:0,feesAmount:0,applications:0,parentRequests:0}},
  provisioning:{status:"IN_PROGRESS",progress:38,message:"Creating your workspace"},
  notifications:[{id:1,title:"Welcome to Makarios",body:"Your free trial is ready.",time:"Today"}],
  team:[{id:1,name:owner,email:"ama@amastudio.test",role:"Owner",status:"Active"}],
  support:[],integrations:[{id:"momo",name:"Mobile Money",status:"Available",provider:"Development"},{id:"whatsapp",name:"WhatsApp",status:"Not connected",provider:"Development"},{id:"email",name:"Business email",status:"Not connected",provider:"Development"}],training:[{id:"welcome",title:"Welcome to Makarios",completed:false},{id:"enquiries",title:"Handling enquiries",completed:false},{id:"payments",title:"Taking payments",completed:false},{id:"team",title:"Inviting your team",completed:false}],
  audit:[{id:1,action:"Workspace created",actor:"System",time:"Today, 08:30"}]
});
const demoUsers:any={
    "ama@amastudio.test":{name:"Ama Mensah",email:"ama@amastudio.test",role:"OWNER",passwordHash:hash("demo-access","ama@amastudio.test"),orgId:"crestfield"},
    "admin@makarios.com":{name:"Kojo Owusu",email:"admin@makarios.com",role:"ADMIN",passwordHash:hash("demo-access","admin@makarios.com")}
  };
const initial:any = {
  users:demoMode?demoUsers:{},
  orgs:demoMode?{crestfield:schoolData(),rising:{...schoolData("Kofi Kitchen","Kofi Asare"),school:{...schoolData("Kofi Kitchen","Kofi Asare").school,city:"Kumasi",students:312,type:"Food and drink"},provisioning:{status:"FAILED",progress:62,message:"Workspace setup needs attention",error:"External development provider timed out during site configuration"}}}:{},
  config:{countries:[{code:"GH",name:"Ghana",currency:"GHS",gateway:"DEVELOPMENT",active:true}],plans:planCatalogue,addOns:addOnCatalogue,blueprints:[{id:"school-gh",name:"Ghana School",vertical:"School",version:1,status:"PUBLISHED"}],features:{payments:"development",provisioning:"development",domains:"development",notifications:"development"}},
  paymentEvents:[{id:1,school:"Ama Studio",amount:299,status:"PENDING",provider:"Development",time:"Today"}],
  globalAudit:[{id:1,action:"Demo environment created",actor:"System",time:"Today, 08:30"}]
};
if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
  const email=process.env.ADMIN_EMAIL.toLowerCase();
  initial.users[email]={name:"Makarios Administrator",email,role:"ADMIN",passwordHash:hash(process.env.ADMIN_PASSWORD,email)};
}
if (!db.prepare("SELECT id FROM app_state WHERE id=1").get()) db.prepare("INSERT INTO app_state VALUES (1,?)").run(JSON.stringify(initial));
const read = () => JSON.parse((db.prepare("SELECT data FROM app_state WHERE id=1").get() as {data:string}).data);
const write = (s:any) => db.prepare("UPDATE app_state SET data=? WHERE id=1").run(JSON.stringify(s));
const migrated=read();
// templates were renamed from trades to descriptions
const renamed:any={Photography:"Creative services",Restaurant:"Food and drink"};
for(const org of Object.values(migrated.orgs) as any[]){
  const was=org.school.type;org.school.type=renamed[was]||was;
  // "What do you photograph?" became "What do you do?", so earlier answers carry over as photography
  if(was==="Photography"&&org.setup?.answers){org.setup.answers.craft??=["Photography"];delete org.setup.answers.shoots}
}
migrated.config??=initial.config;
// what a plan includes is written here, not edited by staff, so a stored copy follows the code (prices stay as stored)
for(const plan of migrated.config.plans){const current=planCatalogue.find(p=>p.id===plan.id);if(current){plan.includes=current.includes;plan.aiCredits=current.aiCredits}}
for(const addOn of migrated.config.addOns){const current:any=addOnCatalogue.find(a=>a.id===addOn.id);if(current)Object.assign(addOn,{description:current.description,plans:current.plans,includedIn:current.includedIn,credits:current.credits})}
if(!migrated.config.addOns){migrated.config.plans=initial.config.plans;migrated.config.addOns=initial.config.addOns}
for(const addOn of addOnCatalogue)if(!migrated.config.addOns.some((a:any)=>a.id===addOn.id))migrated.config.addOns.push(addOn);
migrated.paymentEvents??=initial.paymentEvents;
migrated.globalAudit??=initial.globalAudit;
if(demoMode&&initial.orgs.rising&&!migrated.orgs.rising)migrated.orgs.rising=initial.orgs.rising;
migrated.config.blueprints??=initial.config.blueprints;
for(const org of Object.values(migrated.orgs) as any[]){org.training??=schoolData().training;org.integrations??=schoolData().integrations;org.school.subscriptionStatus??="TRIAL";org.school.accountStatus??="ACTIVE";org.school.workspaceStatus??="ACTIVE";org.school.monthlyPrice??=migrated.config.plans[0].price;org.school.currency??="GHS";org.school.metrics??={feesCollected:0,feesAmount:0,applications:0,parentRequests:0};org.school.dataMode??="SAMPLE"}
// a job cannot outlive the server that was watching it
for(const org of Object.values(migrated.orgs) as any[])if(org.provisioning?.building){org.provisioning={...org.provisioning,building:false,status:"FAILED",message:"Workspace setup needs attention"};org.siteError="The portal restarted while the site was being created. Run it again."}
write(migrated);
const sign = (email:string) => {
  const payload=Buffer.from(JSON.stringify({email,exp:Date.now()+86400000})).toString("base64url");
  return `${payload}.${createHmac("sha256",secret).update(payload).digest("base64url")}`;
};
const session = (req:any) => {
  try{
    const raw=(req.headers.cookie||"").split(";").map((x:string)=>x.trim()).find((x:string)=>x.startsWith("mk_session="))?.slice(11);
    if(!raw)return null; const [payload,sig]=raw.split(".");
    const expected=createHmac("sha256",secret).update(payload).digest("base64url");
    if(!timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return null;
    const parsed=JSON.parse(Buffer.from(payload,"base64url").toString());
    if(parsed.exp<Date.now())return null; return parsed.email;
  }catch{return null}
};
// Monthly credits go to businesses that have paid in the last 35 days, or that staff marked as paying. The status word
// alone is not proof, since an owner can change it. A trial gets a small amount once.
const trialCredits=()=>Number(process.env.AI_TRIAL_CREDITS??30);
const monthlyAllowance=(org:any):Allowance=>{
  if(org.school?.accountStatus==="SUSPENDED")return {period:"suspended",credits:0};
  const paidAt=Date.parse(org.billing?.lastPayment?.paidAt||""),paid=org.billing?.manual||(paidAt&&Date.now()-paidAt<35*86400000);
  if(paid)return {period:new Date().toISOString().slice(0,7),credits:planCatalogue.find(p=>p.id===org.school.planId)?.aiCredits??0};
  return org.school?.subscriptionStatus==="TRIAL"?{period:"trial",credits:trialCredits()}:{period:"none",credits:0};
};
app.use(aiGateway({read,write},monthlyAllowance));
const billingView=(store:any,org:any)=>({
  enabled:paystackEnabled(),mode:paystackMode(),
  amount:org.school?.monthlyPrice===undefined?0:monthlyTotal(org,store.config.addOns),
  subscribed:Boolean(org.billing?.subscriptionCode),lastPayment:org.billing?.lastPayment||null,
  ai:{credits:availableCredits(org,monthlyAllowance(org)),spent:org.ai?.spent??0}
});
const view = (store:any,email:string) => {
  const user=store.users[email]; const data=user.orgId?store.orgs[user.orgId]:(Object.values(store.orgs)[0]||{school:{},provisioning:{},notifications:[],team:[],support:[],integrations:[],training:[],audit:[]});
  const admin=user.role==="ADMIN"?{schools:Object.entries(store.orgs).map(([id,value]:any)=>({id,...value.school,provisioning:value.provisioning,addOns:value.addOns||{},addOnsDone:value.addOnsDone||{},setup:value.setup,notes:value.notes||[],siteError:value.siteError,siteInvite:value.siteInvite,audit:value.audit||[],owner:value.team?.[0]?.name,ownerEmail:value.team?.[0]?.email,users:value.team?.length||1})),canBuildSites,config:store.config,paymentEvents:store.paymentEvents,globalAudit:store.globalAudit,support:Object.entries(store.orgs).flatMap(([orgId,value]:any)=>value.support.map((ticket:any)=>({...ticket,orgId,school:value.school.name})))}:undefined;
  const {notes:_notes,siteError:_siteError,siteInvite:_siteInvite,billing:_billing,...shared}=data;
  const {billing:_adminBilling,...adminData}=data;
  return {...(user.role==="ADMIN"?adminData:shared),billing:billingView(store,data),session:{name:user.name,email:user.email,role:user.role},catalog:store.config,admin};
};
const requireUser=(req:any,res:any,next:any)=>{
  const email=session(req);if(!email)return res.status(401).json({error:"Please sign in"});
  const s=read(),user=s.users[email];if(!user)return res.status(401).json({error:"Session expired"});
  if(user.orgId&&s.orgs[user.orgId]?.school.accountStatus==="SUSPENDED")return res.status(423).json({error:"This account is suspended. Contact Makarios support."});
  req.email=email;next();
};
const validEmail=(x:any)=>typeof x==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)&&x.length<160;
const text=(x:any,min=2,max=120)=>typeof x==="string"&&x.trim().length>=min&&x.trim().length<=max;

app.get("/api/state",(req:any,res)=>{const s=read(),email=session(req);if(email&&s.users[email]){const user=s.users[email];if(user.orgId&&s.orgs[user.orgId]?.school.accountStatus==="SUSPENDED")return res.status(423).json({error:"This account is suspended. Contact Makarios support."});return res.json(view(s,email))}const {notes:_notes,siteError:_siteError,siteInvite:_siteInvite,...sample}=s.orgs.crestfield||{};const demo=demoMode?sample:{school:{},provisioning:{},notifications:[],team:[],support:[],integrations:[],training:[],audit:[]};res.json({...demo,session:null,catalog:s.config,demoMode})});
app.post("/api/login",(req,res)=>{
  const s=read(),email=String(req.body.email||"").toLowerCase(),user=s.users[email];
  const supplied=req.body.password||"";
  if(!user||!text(supplied,8,100)||user.passwordHash!==hash(supplied,email))return res.status(401).json({error:"Email or password is incorrect"});
  if(user.orgId&&s.orgs[user.orgId]?.school.accountStatus==="SUSPENDED")return res.status(423).json({error:"This account is suspended. Contact Makarios support."});
  res.setHeader("Set-Cookie",`mk_session=${sign(email)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${process.env.NODE_ENV==="production"?"; Secure":""}`);
  const data=user.orgId?s.orgs[user.orgId]:null,event={id:Date.now(),action:"Signed in",actor:user.name,time:new Date().toISOString()};if(data)data.audit.unshift(event);else s.globalAudit.unshift(event);write(s);res.json(view(s,email));
});
app.post("/api/logout",(_req,res)=>{res.setHeader("Set-Cookie","mk_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");res.json({ok:true})});
app.post("/api/onboarding",(req,res)=>{
  const {owner,email,school,city,type,password,planId}=req.body,mail=String(email||"").toLowerCase();
  if(!text(owner)||!validEmail(mail)||!text(school)||!text(city)||!text(type)||!text(password,8,100))return res.status(400).json({error:"Please complete every field with valid information"});
  const s=read();if(s.users[mail])return res.status(409).json({error:"An account with this email already exists"});
  const chosen=s.config.plans.find((p:any)=>p.active&&p.id===planId);
  if(planId&&!chosen)return res.status(400).json({error:"Choose an available plan"});
  const plan=chosen||s.config.plans.find((p:any)=>p.active)||s.config.plans[0],orgId=`org_${Date.now()}`,data=schoolData(school.trim(),owner.trim(),plan,false);data.school.city=city.trim();data.school.students=0;data.school.type=type;data.team[0].email=mail;
  s.users[mail]={name:owner.trim(),email:mail,role:"OWNER",passwordHash:hash(password,mail),orgId};s.orgs[orgId]=data;write(s);
  res.setHeader("Set-Cookie",`mk_session=${sign(mail)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${process.env.NODE_ENV==="production"?"; Secure":""}`);res.status(201).json(view(s,mail));
});
// Sites are created by the script in dev/: in the Docker containers on a laptop, or on the production server
// itself when ALLOW_SITE_BUILD is set there (with MAKARIOS_BENCH and MAKARIOS_SITE_BASE for the script).
const canBuildSites=process.env.NODE_ENV!=="production"||process.env.ALLOW_SITE_BUILD==="true";
const siteScript=process.env.SITE_SCRIPT||path.resolve(here,"../dev/create_site.py");
const siteTemplates=["Creative services","Food and drink","Personal brand","Musicians and freelancers","Hotels and stays"];
let building=false; // one at a time: creating a site is heavy
/** A site name from the business name that no other business or shared test site holds. */
const siteName=(store:any,orgId:string)=>{
  // an address label holds at most 63 characters
  const base=store.orgs[orgId].school.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40).replace(/^-+|-+$/g,"")||"business";
  const taken=new Set(["photo","restaurant","app","admin","api","www","mail","demo",...Object.entries(store.orgs).filter(([id])=>id!==orgId).map(([,o]:any)=>o.site)]);
  let name=base;for(let n=2;taken.has(name);n++)name=`${base}-${n}`;
  return name;
};
const finishSite=(orgId:string,url:string|undefined,failure:string,invite?:string)=>{
  const s=read(),org=s.orgs[orgId];if(!org)return;
  const kept=org.provisioning.url;
  org.provisioning=url?{status:"READY",progress:100,message:"Your workspace is ready",url}:{status:"FAILED",progress:0,message:"Workspace setup needs attention",...(kept?{url:kept}:{})};
  org.siteError=url?undefined:failure;if(url)org.siteInvite=invite;if(url)org.school.workspace="Ready";
  const entry={id:Date.now(),action:url?"Site set up":"Site setup failed",actor:"System",time:new Date().toISOString(),orgId,school:org.school.name};
  org.audit.unshift(entry);s.globalAudit.unshift(entry);write(s);
};
// Signs an owner into their own site. Staff and teammates get no pass.
app.post("/api/site/pass",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email],org=user.orgId?s.orgs[user.orgId]:undefined;
  if(user.role!=="OWNER"||!org)return res.status(403).json({error:"Only the business owner can open the workspace"});
  if(org.school.accountStatus==="SUSPENDED")return res.status(423).json({error:"This account is suspended. Contact Makarios support."});
  if(!org.provisioning?.url)return res.status(409).json({error:"Your workspace is not ready yet"});
  const site=new URL(org.provisioning.url);
  // a pass sent over plain http could be read on the way
  if(process.env.NODE_ENV==="production"&&site.protocol!=="https:")return res.status(409).json({error:"Your site is not secure yet. Contact Makarios support."});
  const entry={id:Date.now(),action:"Opened workspace",actor:user.name,time:new Date().toISOString(),orgId:user.orgId,school:org.school.name};
  org.audit.unshift(entry);s.globalAudit.unshift(entry);write(s);
  res.setHeader("Cache-Control","no-store");
  res.json({url:`${site.origin}/api/method/makarios_core.sso.login?token=${signPass(ssoSecret(secret,user.orgId),site.hostname,user.email)}`});
});
const buildSite=(orgId:string,email:string)=>{
  building=true;
  let output="",errors="",done=false;
  const finish=(url?:string,failure="",invite?:string)=>{if(done)return;done=true;building=false;finishSite(orgId,url,failure,invite)};
  // the site is told where the AI gateway is and given its own key; only the key's hash is kept here
  const aiEnv:any={};
  if(process.env.PORTAL_URL){const s=read();aiEnv.MAKARIOS_AI_KEY=issueKey(s,orgId);aiEnv.MAKARIOS_AI_URL=process.env.PORTAL_URL;aiEnv.MAKARIOS_AI_MODEL=allowedModels()[0];write(s)}
  const ssoEnv={MAKARIOS_SSO_SECRET:ssoSecret(secret,orgId),MAKARIOS_PORTAL_URL:process.env.PORTAL_URL||""};
  const child=spawn("python3",[siteScript,email],{env:{...process.env,...aiEnv,...ssoEnv,DB_PATH:dbPath,PYTHONUNBUFFERED:"1"},stdio:["ignore","pipe","pipe"]});
  child.stdout.on("data",data=>{output=(output+data).slice(-20000)});
  child.stderr.on("data",data=>{errors=(errors+data).slice(-20000)});
  child.on("error",error=>{console.error(error);finish(undefined,"The site command could not be started.")});
  child.on("close",code=>{
    const url=code===0?output.match(/Ready: (http\S+)/)?.[1]:undefined;
    if(!url)console.error(`Site setup for ${orgId} failed (exit ${code})\n${output}\n${errors}`);
    finish(url,errors.trim().split("\n").pop()?.slice(0,300)||"Site setup did not finish.",output.match(/Invite: (http\S+)/)?.[1]);
  });
};
app.post("/api/admin/site",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="ADMIN")return res.status(403).json({error:"Administrator access required"});
  if(!canBuildSites)return res.status(400).json({error:"Site creation is switched off on this portal"});
  const orgId=String(req.body.orgId||""),org=s.orgs[orgId];if(!org)return res.status(404).json({error:"Business not found"});
  if(!siteTemplates.includes(org.school.type))return res.status(400).json({error:`There is no site setup for the ${org.school.type} template yet`});
  if(!org.setup?.completedAt)return res.status(400).json({error:"This business has not finished the setup questions"});
  const email=Object.keys(s.users).find(key=>s.users[key].orgId===orgId);if(!email)return res.status(400).json({error:"This business has no owner account"});
  if(building)return res.status(409).json({error:"Another site is being set up. Try again when it finishes."});
  org.site??=siteName(s,orgId);org.siteError=undefined;
  org.provisioning={status:"IN_PROGRESS",progress:50,message:"Creating your workspace",building:true,...(org.provisioning.url?{url:org.provisioning.url}:{})};
  const entry={id:Date.now(),action:"Site setup started",actor:user.name,time:new Date().toISOString(),orgId,school:org.school.name};
  org.audit.unshift(entry);s.globalAudit.unshift(entry);write(s);
  buildSite(orgId,email);res.status(202).json(view(s,req.email));
});
app.post("/api/admin/ai/credits",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="ADMIN")return res.status(403).json({error:"Administrator access required"});
  const org=s.orgs[String(req.body.orgId||"")],credits=Number(req.body.credits);
  if(!org)return res.status(404).json({error:"Business not found"});
  if(!Number.isInteger(credits)||credits===0||Math.abs(credits)>100000)return res.status(400).json({error:"Enter a whole number of credits, up to 100,000"});
  grantCredits(s,req.body.orgId,credits);
  const entry={id:Date.now(),action:`${credits>0?"Added":"Removed"} ${Math.abs(credits)} website builder credits`,actor:user.name,time:new Date().toISOString(),orgId:req.body.orgId,school:org.school.name};
  org.audit.unshift(entry);s.globalAudit.unshift(entry);write(s);res.json({credits:org.ai.credits,spent:org.ai.spent});
});
// Issues a new key, which replaces the old one. Shown once: only its hash is kept. For connecting a site that already exists.
app.post("/api/admin/ai/key",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="ADMIN")return res.status(403).json({error:"Administrator access required"});
  const orgId=String(req.body.orgId||"");if(!s.orgs[orgId])return res.status(404).json({error:"Business not found"});
  const key=issueKey(s,orgId);write(s);res.json({key,url:process.env.PORTAL_URL||""});
});
app.post("/api/provision/retry",requireUser,async(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(!["OWNER","ADMIN"].includes(user.role))return res.status(403).json({error:"Not permitted"});
  const orgId=user.role==="ADMIN"&&req.body.orgId?s.orgs[req.body.orgId]?req.body.orgId:null:user.orgId;if(!orgId)return res.status(404).json({error:"Business not found"});
  if(user.role==="OWNER"&&s.orgs[orgId].school.workspaceStatus==="SUSPENDED")return res.status(423).json({error:"This workspace is suspended. Contact Makarios support."});
  if(s.orgs[orgId].site)return res.status(409).json({error:"Makarios is setting up your site"});
  const data=s.orgs[orgId],job=await developmentServices.provisioning.provision({organizationId:orgId,blueprintId:"school-gh"}),result=await developmentServices.provisioning.getStatus(job.jobId);data.provisioning={status:result.status.toUpperCase(),progress:100,message:"Your workspace is ready",jobId:job.jobId,provider:developmentServices.provisioning.mode};data.school.workspace="Ready";const event={id:Date.now(),action:"Development workspace setup completed",actor:user.name,time:new Date().toISOString()};data.audit.unshift(event);s.globalAudit.unshift({...event,school:data.school.name});write(s);res.json(view(s,req.email));
});
const validPrice=(x:any)=>typeof x==="number"&&Number.isFinite(x)&&x>0&&x<=100000;
app.post("/api/admin/config",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="ADMIN")return res.status(403).json({error:"Administrator access required"});
  const {planId,addOnId,planName,price,storageGb}=req.body;
  if(!validPrice(Number(price)))return res.status(400).json({error:"Enter a price above zero"});
  let changed:string;
  if(addOnId){
    const addOn=s.config.addOns.find((a:any)=>a.id===addOnId);if(!addOn)return res.status(404).json({error:"Add-on not found"});
    addOn.price=Number(price);changed=`${addOn.name} price set to GHS ${addOn.price}`;
  }else{
    const plan=planId?s.config.plans.find((p:any)=>p.id===planId):s.config.plans[0];if(!plan)return res.status(404).json({error:"Plan not found"});
    if(planName!==undefined){if(!text(planName))return res.status(400).json({error:"Enter a plan name"});plan.name=planName.trim()}
    if(storageGb!==undefined){if(!Number.isInteger(Number(storageGb))||Number(storageGb)<1||Number(storageGb)>1000)return res.status(400).json({error:"Storage must be 1 to 1000 GB"});plan.storageGb=Number(storageGb)}
    plan.price=Number(price);changed=`${plan.name} plan set to GHS ${plan.price}, ${plan.storageGb} GB`;
  }
  s.globalAudit.unshift({id:Date.now(),action:changed,actor:user.name,time:new Date().toISOString()});write(s);res.json(view(s,req.email));
});
/** One readable line for the activity record, worded after the change has been applied. */
const describeAction=(action:string,body:any,org:any)=>({
  change_plan:`Plan changed to ${org?.school.plan}`,
  extend_trial:`Trial extended to ${org?.school.trialEnds}`,
  add_note:"Internal note added",
  complete_request:`Request completed: ${body.value}`,
  toggle_school:org?.school.accountStatus==="SUSPENDED"?"Account suspended":"Account reactivated",
  toggle_workspace:org?.school.workspaceStatus==="SUSPENDED"?"Site suspended":"Site resumed",
  activate_subscription:"Subscription activated",
  confirm_payment:"Payment confirmed",
  close_support:"Support request closed",
  toggle_country:`Country ${body.id} changed`,
  publish_blueprint:`Template ${body.id} published`
}[action]||action);
app.post("/api/admin/action",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="ADMIN")return res.status(403).json({error:"Administrator access required"});
  const {action,id}=req.body;
  if(action==="toggle_country"){const item=s.config.countries.find((x:any)=>x.code===id);if(!item)return res.status(404).json({error:"Country not found"});item.active=!item.active}
  else if(action==="publish_blueprint"){const item=s.config.blueprints.find((x:any)=>x.id===id);if(!item)return res.status(404).json({error:"Blueprint not found"});item.version+=1;item.status="PUBLISHED"}
  else if(action==="activate_subscription"){const org=s.orgs[id];if(!org)return res.status(404).json({error:"Business not found"});org.billing={references:[],...org.billing,manual:true};org.school.subscriptionStatus="ACTIVE"}
  else if(action==="toggle_school"){const org=s.orgs[id];if(!org)return res.status(404).json({error:"Business not found"});org.school.accountStatus=org.school.accountStatus==="SUSPENDED"?"ACTIVE":"SUSPENDED"}
  else if(action==="toggle_workspace"){const org=s.orgs[id];if(!org)return res.status(404).json({error:"Business not found"});org.school.workspaceStatus=org.school.workspaceStatus==="SUSPENDED"?"ACTIVE":"SUSPENDED"}
  else if(action==="close_support"){let found=false;for(const org of Object.values(s.orgs) as any[]){const ticket=org.support.find((x:any)=>x.id===id);if(ticket){ticket.status="Closed";found=true}}if(!found)return res.status(404).json({error:"Ticket not found"})}
  else if(action==="confirm_payment"){const event=s.paymentEvents.find((x:any)=>x.id===id);if(!event)return res.status(404).json({error:"Payment event not found"});event.status="CONFIRMED"}
  else if(["change_plan","extend_trial","add_note","complete_request"].includes(action)){
    const org=s.orgs[id],value=req.body.value;if(!org)return res.status(404).json({error:"Business not found"});
    if(action==="change_plan"){
      const plan=s.config.plans.find((p:any)=>p.active&&p.id===value);if(!plan)return res.status(400).json({error:"Choose an available plan"});
      Object.assign(org.school,{plan:plan.name,planId:plan.id,monthlyPrice:plan.price});
      // a monthly add-on the new plan does not offer stops being billed
      for(const addOn of s.config.addOns)if(addOn.billing==="month"&&!addOn.plans.includes(plan.id)&&org.addOns?.[addOn.id])org.addOns[addOn.id]=0;
    }else if(action==="extend_trial"){
      if(org.school.subscriptionStatus!=="TRIAL")return res.status(400).json({error:"Only a trial can be extended"});
      if(![7,14,30].includes(value))return res.status(400).json({error:"Extend by 7, 14 or 30 days"});
      const from=Math.max(Date.now(),Date.parse(org.school.trialEnds)||0);
      org.school.trialEnds=new Date(from+value*86400000).toISOString().slice(0,10);
    }else if(action==="add_note"){
      if(!text(value,2,500))return res.status(400).json({error:"Write a note of 2 to 500 characters"});
      org.notes=[{id:Date.now(),text:value.trim(),author:user.name,time:new Date().toISOString()},...(org.notes||[])];
    }else{
      const addOn=s.config.addOns.find((a:any)=>a.id===value&&(a.billing==="once"||a.needsSetup));
      if(!addOn||!org.addOns?.[addOn.id]||org.addOnsDone?.[addOn.id])return res.status(400).json({error:"That request is not open"});
      // a monthly add-on stays on the bill once it is connected, a one-off simply ends
      if(addOn.credits)grantCredits(s,id,addOn.credits);
      if(addOn.needsSetup)org.addOnsDone={...org.addOnsDone,[addOn.id]:true};else org.addOns[addOn.id]=0;
    }
  }
  else return res.status(400).json({error:"Unknown action"});
  const target=s.orgs[id],entry={id:Date.now(),action:describeAction(action,req.body,target),actor:user.name,time:new Date().toISOString(),...(target?{orgId:id,school:target.school.name}:{})};
  if(target)target.audit.unshift(entry);
  s.globalAudit.unshift(entry);write(s);res.json(view(s,req.email));
});
app.post("/api/team",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Only the business owner can invite teammates"});
  if(!validEmail(req.body.email)||!text(req.body.name))return res.status(400).json({error:"Enter a valid teammate name and email"});
  const planId=s.orgs[user.orgId].school.planId;
  // the owner counts as one of the people
  const people=planId==="business"?5:planId==="solo"&&s.orgs[user.orgId].addOns?.team?3:1;
  if(people===1)return res.status(403).json({error:"Your plan is for one user. Add team access to invite people."});
  if(s.orgs[user.orgId].team.length>=people)return res.status(403).json({error:`Your plan allows ${people} people, counting you.`});
  s.orgs[user.orgId].team.push({id:Date.now(),name:req.body.name.trim(),email:req.body.email.toLowerCase(),role:"Administrator",status:"Invited"});write(s);res.json(view(s,req.email));
});
app.post("/api/setup",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  const org=s.orgs[user.orgId],questions=stepsFor(org.school.type,org.school.planId).flatMap(step=>step.questions),{answers,finish}=req.body;
  if(!answers||typeof answers!=="object"||Array.isArray(answers))return res.status(400).json({error:"Nothing to save"});
  const next={...org.setup?.answers};
  for(const [id,value] of Object.entries(answers)){
    const question=questions.find(q=>q.id===id);if(!question)return res.status(400).json({error:"Unknown question"});
    const clean=cleanAnswer(question,value);if(clean===undefined)return res.status(400).json({error:`Check your answer to: ${question.label}${question.type==="priceList"?" Each row needs a name and a price.":""}`});
    next[id]=clean;
  }
  const missing=questions.find(q=>!q.optional&&!isAnswered(next[q.id]));
  // a finished questionnaire stays complete, so edits cannot blank a required answer
  if((finish||org.setup?.completedAt)&&missing)return res.status(400).json({error:`Please answer: ${missing.label}`});
  const completedAt=org.setup?.completedAt||(finish?new Date().toISOString():undefined);
  if(completedAt&&!org.setup?.completedAt){
    const entry={id:Date.now(),action:"Setup questions completed",actor:user.name,time:completedAt,orgId:user.orgId,school:org.school.name};
    org.audit.unshift(entry);s.globalAudit.unshift(entry);
  }
  org.setup={answers:next,completedAt};write(s);res.json(view(s,req.email));
});
app.post("/api/addons",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  const org=s.orgs[user.orgId],{id,quantity}=req.body,addOn=s.config.addOns.find((a:any)=>a.id===id);
  if(!addOn||!Number.isInteger(quantity)||quantity<0||quantity>addOn.max)return res.status(400).json({error:"Choose a valid add-on and amount"});
  if(quantity>0&&!addOn.plans.includes(org.school.planId))return res.status(400).json({error:"That add-on is not available on your plan"});
  org.addOns={...org.addOns,[id]:quantity};if(quantity===0&&org.addOnsDone)delete org.addOnsDone[id];
  org.audit.unshift({id:Date.now(),action:`Add-on ${addOn.name} set to ${quantity}`,actor:user.name,time:new Date().toISOString()});write(s);res.json(view(s,req.email));
});
app.post("/api/support",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(!user.orgId||!text(req.body.subject,5,200))return res.status(400).json({error:"Describe what you need help with"});
  s.orgs[user.orgId].support.unshift({id:Date.now(),subject:req.body.subject.trim(),category:"General support",status:"Open",time:new Date().toISOString()});write(s);res.json(view(s,req.email));
});
app.post("/api/school",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  if(!text(req.body.name)||!text(req.body.city))return res.status(400).json({error:"Enter a valid business name and location"});
  Object.assign(s.orgs[user.orgId].school,{name:req.body.name.trim(),city:req.body.city.trim(),type:req.body.type||s.orgs[user.orgId].school.type});write(s);res.json(view(s,req.email));
});
app.post("/api/domain",requireUser,async(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  const domain=String(req.body.domain||"").toLowerCase(),verification=await developmentServices.domain.verify(domain);if(!verification.verified)return res.status(400).json({error:"Enter a valid domain"});
  s.orgs[user.orgId].school.domain=domain;s.orgs[user.orgId].audit.unshift({id:Date.now(),action:`Domain ${domain} submitted for verification`,actor:user.name,time:new Date().toISOString()});write(s);res.json(view(s,req.email));
});
// ---- Paystack billing for the portal's own subscriptions ----
const billingOf=(org:any)=>(org.billing??={references:[]});
const logBilling=(s:any,orgId:string,action:string,actor="Paystack")=>{
  const org=s.orgs[orgId],entry={id:Date.now(),action,actor,time:new Date().toISOString(),orgId,school:org.school.name};
  org.audit.unshift(entry);s.globalAudit.unshift(entry);
};
/** Records a successful payment once per reference, whichever of the webhook and the return page sees it first. */
const applyCharge=(s:any,orgId:string,charge:{reference:string;amount:number;paidAt?:string})=>{
  const org=s.orgs[orgId];if(!org)return false;
  const billing=billingOf(org);if(billing.references.includes(charge.reference))return false;
  billing.references=[charge.reference,...billing.references].slice(0,50);
  billing.lastPayment={reference:charge.reference,amount:charge.amount/100,paidAt:charge.paidAt||new Date().toISOString()};
  org.school.subscriptionStatus=org.school.subscriptionStatus==="CANCEL_AT_PERIOD_END"?"CANCEL_AT_PERIOD_END":"ACTIVE";
  s.paymentEvents.unshift({id:Date.now(),school:org.school.name,amount:charge.amount/100,status:"CONFIRMED",provider:"Paystack",time:billing.lastPayment.paidAt});
  logBilling(s,orgId,`Payment of GHS ${charge.amount/100} received`);
  return true;
};
const orgByEmail=(s:any,email:string)=>{
  const user=s.users[String(email||"").toLowerCase()];return user?.orgId&&s.orgs[user.orgId]?user.orgId:null;
};
app.post("/api/billing/checkout",requireUser,async(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  if(!paystackEnabled())return res.status(400).json({error:"Online payment is not switched on yet"});
  const org=s.orgs[user.orgId],amount=monthlyTotal(org,s.config.addOns);
  if(!(amount>0))return res.status(400).json({error:"There is nothing to pay for this plan"});
  try{
    const code=await ensurePlan(s.config.paystackPlans??={},amount);
    const origin=process.env.PORTAL_URL||`${req.headers["x-forwarded-proto"]||req.protocol}://${req.get("host")}`;
    const reference=`mk_${user.orgId}_${Date.now()}`;
    const init=await paystack("POST","/transaction/initialize",{email:user.email,amount:toPesewas(amount),currency:"GHS",plan:code,reference,callback_url:`${origin}/app/billing`,metadata:{orgId:user.orgId,plan:org.school.planId}});
    write(s);res.json({url:init.authorization_url,reference:init.reference||reference});
  }catch(e:any){console.error("Paystack checkout failed",e.message);res.status(502).json({error:"We could not reach the payment provider. Please try again."})}
});
// Called when the customer comes back from Paystack, so the page is right before the webhook arrives.
app.post("/api/billing/verify",requireUser,async(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  const reference=String(req.body.reference||"");if(!/^mk_[\w-]+_\d+$/.test(reference))return res.status(400).json({error:"Unknown payment reference"});
  try{
    const tx=await paystack("GET",`/transaction/verify/${encodeURIComponent(reference)}`);
    if(tx.metadata?.orgId!==user.orgId)return res.status(403).json({error:"That payment belongs to another business"});
    if(tx.status==="success"&&tx.currency==="GHS"){applyCharge(s,user.orgId,{reference,amount:tx.amount,paidAt:tx.paid_at});write(s)}
    res.json(view(read(),req.email));
  }catch(e:any){console.error("Paystack verify failed",e.message);res.status(502).json({error:"We could not confirm the payment yet. It will update shortly."})}
});
app.post("/api/paystack/webhook",async(req:any,res)=>{
  if(!validSignature(req.rawBody,req.headers["x-paystack-signature"]))return res.status(401).json({error:"Bad signature"});
  const event=req.body||{},data=event.data||{};
  // Paystack has no event id, so the event name plus the object it concerns stands in for one
  const eventId=`${event.event}:${data.id??data.reference??data.subscription_code??""}:${data.paid_at??data.createdAt??data.created_at??""}`;
  if(db.prepare("SELECT 1 FROM paystack_events WHERE id=?").get(eventId))return res.json({ok:true,duplicate:true});
  const s=read();
  try{
    if(event.event==="charge.success"){
      const orgId=data.metadata?.orgId&&s.orgs[data.metadata.orgId]?data.metadata.orgId:orgByEmail(s,data.customer?.email);
      if(orgId&&data.currency==="GHS")applyCharge(s,orgId,{reference:String(data.reference),amount:Number(data.amount),paidAt:data.paid_at});
    }else if(event.event==="subscription.create"){
      const orgId=orgByEmail(s,data.customer?.email);
      if(orgId){
        const billing=billingOf(s.orgs[orgId]),old={code:billing.subscriptionCode,token:billing.emailToken};
        Object.assign(billing,{subscriptionCode:data.subscription_code,emailToken:data.email_token,customerCode:data.customer?.customer_code});
        logBilling(s,orgId,"Monthly billing started");
        // a changed amount means a new subscription, so the one it replaces must stop charging
        if(old.code&&old.code!==data.subscription_code)await paystack("POST","/subscription/disable",{code:old.code,token:old.token}).catch(e=>console.error("Could not stop the replaced subscription",e.message));
      }
    }else if(event.event==="invoice.payment_failed"){
      const orgId=orgByEmail(s,data.customer?.email);
      if(orgId){s.orgs[orgId].school.subscriptionStatus="PAST_DUE";logBilling(s,orgId,"Monthly payment failed")}
    }else if(event.event==="subscription.disable"||event.event==="subscription.not_renew"){
      const orgId=orgByEmail(s,data.customer?.email);
      if(orgId&&billingOf(s.orgs[orgId]).subscriptionCode===data.subscription_code){
        // a cancel the owner scheduled keeps its status, so access runs to the end of the paid month
        if(event.event==="subscription.disable"&&s.orgs[orgId].school.subscriptionStatus!=="CANCEL_AT_PERIOD_END")s.orgs[orgId].school.subscriptionStatus="CANCELLED";
        logBilling(s,orgId,event.event==="subscription.disable"?"Subscription ended":"Subscription will not renew");
      }
    }
    write(s);db.prepare("INSERT OR IGNORE INTO paystack_events VALUES (?,?)").run(eventId,new Date().toISOString());
    res.json({ok:true});
  }catch(e:any){console.error("Paystack webhook failed",event.event,e);res.status(500).json({error:"Could not process the event"})}
});
app.post("/api/subscription",requireUser,async(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(user.role!=="OWNER"||!user.orgId)return res.status(403).json({error:"Business owner access required"});
  if(!["ACTIVE","CANCEL_AT_PERIOD_END"].includes(req.body.status))return res.status(400).json({error:"Invalid subscription status"});
  const org=s.orgs[user.orgId],billing=billingOf(org);
  if(paystackEnabled()&&billing.subscriptionCode){
    try{await paystack("POST",req.body.status==="ACTIVE"?"/subscription/enable":"/subscription/disable",{code:billing.subscriptionCode,token:billing.emailToken})}
    catch(e:any){console.error("Paystack subscription change failed",e.message);return res.status(502).json({error:"We could not change the subscription with the payment provider. Please try again."})}
  }
  org.school.subscriptionStatus=req.body.status;org.audit.unshift({id:Date.now(),action:req.body.status==="ACTIVE"?"Subscription resumed":"Subscription scheduled to end",actor:user.name,time:new Date().toISOString()});write(s);res.json(view(s,req.email));
});
app.post("/api/training",requireUser,(req:any,res)=>{
  const s=read(),user=s.users[req.email];if(!user.orgId)return res.status(403).json({error:"Business access required"});const item=s.orgs[user.orgId].training.find((x:any)=>x.id===req.body.id);if(!item)return res.status(404).json({error:"Training guide not found"});item.completed=true;write(s);res.json(view(s,req.email));
});

app.use((err:any,_req:any,res:any,_next:any)=>{console.error(err);res.status(500).json({error:"Something went wrong. Please try again."})});
if(process.env.NODE_ENV==="production"){app.use(express.static(path.join(here,"dist")));app.use((_req,res)=>res.sendFile(path.join(here,"dist","index.html")))}
const port=Number(process.env.PORT||3001);
app.listen(port,process.env.HOST||"0.0.0.0",()=>console.log(`Makarios API listening on port ${port}`));