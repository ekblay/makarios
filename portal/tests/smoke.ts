import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { ssoSecret } from "../src/sso";
import fs from "node:fs";

const paystackCalls:{path:string;body:any}[]=[];
const fakePaystack=http.createServer((req,res)=>{
  let raw="";req.on("data",c=>raw+=c);req.on("end",()=>{
    const body=raw?JSON.parse(raw):undefined;paystackCalls.push({path:req.url!,body});
    const reply=(data:any)=>{res.setHeader("content-type","application/json");res.end(JSON.stringify({status:true,data}))};
    if(req.url==="/plan")return reply({plan_code:"PLN_fake"});
    if(req.url==="/transaction/initialize")return reply({authorization_url:"https://checkout.paystack.test/abc",reference:body.reference});
    if(req.url!.startsWith("/transaction/verify/")){const ref=decodeURIComponent(req.url!.split("/").pop()!);return reply({status:"success",currency:"GHS",amount:5000,paid_at:"2026-12-14T10:00:00Z",reference:ref,metadata:{orgId:ref.split("_").slice(1,3).join("_")}})}
    if(req.url==="/subscription/disable"||req.url==="/subscription/enable")return reply({});
    res.statusCode=404;res.end("{}");
  });
}).listen(3102);
const aiCalls:any[]=[];
const fakeUpstream=http.createServer((req,res)=>{
  let raw="";req.on("data",c=>raw+=c);req.on("end",()=>{
    const body=JSON.parse(raw);aiCalls.push({url:req.url,auth:req.headers.authorization,body});
    if(body.stream){res.setHeader("content-type","text/event-stream");res.write('data: {"choices":[{"delta":{"content":"hi"}}]}\n\n');res.write('data: {"choices":[],"usage":{"prompt_tokens":2000,"completion_tokens":1000}}\n\ndata: [DONE]\n\n');return res.end()}
    res.setHeader("content-type","application/json");res.end(JSON.stringify({choices:[{message:{content:"hello"}}],usage:{prompt_tokens:1000,completion_tokens:500}}));
  });
}).listen(3103);
const port=3101,dbPath="/tmp/makarios-test.db";
if(fs.existsSync(dbPath))fs.unlinkSync(dbPath);
const server=spawn("node",["--import","tsx","server.ts"],{env:{...process.env,PORT:String(port),DB_PATH:dbPath,SESSION_SECRET:"test-secret",SITE_SCRIPT:"tests/fake_site.py",PAYSTACK_SECRET_KEY:"sk_test_fake",PAYSTACK_API_URL:"http://127.0.0.1:3102",PORTAL_URL:"https://portal.test",AI_UPSTREAM_URL:"http://127.0.0.1:3103",AI_UPSTREAM_KEY:"upstream-secret",AI_MODELS:"claude-test",AI_PRICES:"claude-test:3:15",AI_TRIAL_CREDITS:"0"},stdio:["ignore","pipe","pipe"]});
const base=`http://127.0.0.1:${port}`;
const wait=()=>new Promise<void>((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error("Server did not start")),10000);
  server.stdout.on("data",data=>{if(String(data).includes("listening")){clearTimeout(timer);resolve()}});
  server.stderr.on("data",data=>process.stderr.write(data));
});
const call=async(path:string,body?:unknown,cookie?:string)=>{
  const response=await fetch(base+path,{method:body?"POST":"GET",headers:{"content-type":"application/json",...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});
  return {status:response.status,data:await response.json(),cookie:response.headers.get("set-cookie")?.split(";")[0]};
};

try{
  await wait();
  const anonymous=await call("/api/state");
  assert.equal(anonymous.status,200);
  assert.equal(anonymous.data.session,null);
  assert.equal((await call("/api/provision/retry",{})).status,401,"Anonymous mutation blocked");

  const owner=await call("/api/login",{email:"ama@amastudio.test",password:"demo-access"});
  assert.equal(owner.status,200);
  assert.equal(owner.data.session.role,"OWNER");
  assert.equal((await call("/api/admin/config",{planName:"Bad",price:1},owner.cookie)).status,403,"Owner cannot administer catalog");

  const unique=`head-${Date.now()}@oak.edu.gh`;
  const signup=await call("/api/onboarding",{owner:"Esi Boateng",email:unique,password:"secure-pass",school:"Oak Academy",city:"Kumasi",students:120,type:"Private School"});
  assert.equal(signup.status,201);
  assert.equal(signup.data.school.name,"Oak Academy");
  assert.equal(signup.data.school.dataMode,"LIVE");
  assert.equal(signup.data.school.metrics.applications,0);
  assert.notEqual(signup.data.school.name,owner.data.school.name,"School data is isolated");
  const invite=await call("/api/team",{name:"Kwame",email:"kwame@oak.edu.gh"},signup.cookie);
  assert.equal(invite.status,200);
  assert.equal(invite.data.team.length,2);
  const ready=await call("/api/provision/retry",{},signup.cookie);
  assert.equal(ready.data.provisioning.status,"READY");

  const tier={owner:"Ama Sika",password:"secure-pass",school:"Sika Studio",city:"Accra",students:10,type:"Creative services"};
  const website=await call("/api/onboarding",{...tier,email:`web-${Date.now()}@sika.test`,planId:"website"});
  assert.equal(website.data.school.monthlyPrice,149,"The chosen plan sets the price");
  assert.equal((await call("/api/onboarding",{...tier,email:`bad-${Date.now()}@sika.test`,planId:"free-forever"})).status,400,"Unknown plan rejected");

  const buy=(id:string,quantity:number)=>call("/api/addons",{id,quantity},website.cookie);
  assert.equal((await buy("storage",2)).data.addOns.storage,2,"Storage add-ons stack");
  assert.equal((await buy("team",1)).status,400,"Add-on not offered on this plan");
  assert.equal((await buy("storage",-1)).status,400,"Negative amount rejected");
  assert.equal((await call("/api/team",{name:"Yaw",email:"yaw@sika.test"},website.cookie)).status,403,"One-user plan cannot invite");

  const admin=await call("/api/login",{email:"admin@makarios.com",password:"demo-access"});
  assert.equal(admin.data.session.role,"ADMIN");
  assert.ok(admin.data.admin.schools.some((x:any)=>x.name==="Oak Academy"));
  const config=await call("/api/admin/config",{planName:"Makarios School",price:549},admin.cookie);
  assert.equal(config.status,200);
  assert.equal(config.data.admin.config.plans[0].price,549);
  const country=await call("/api/admin/action",{action:"toggle_country",id:"GH"},admin.cookie);
  assert.equal(country.status,200);
  assert.equal(country.data.admin.config.countries[0].active,false);
  const blueprint=await call("/api/admin/action",{action:"publish_blueprint",id:"school-gh"},admin.cookie);
  assert.equal(blueprint.data.admin.config.blueprints[0].version,2);
  const subscription=await call("/api/admin/action",{action:"activate_subscription",id:"crestfield"},admin.cookie);
  assert.equal(subscription.data.admin.schools.find((x:any)=>x.id==="crestfield").subscriptionStatus,"ACTIVE");
  const suspended=await call("/api/admin/action",{action:"toggle_school",id:"crestfield"},admin.cookie);
  assert.equal(suspended.data.admin.schools.find((x:any)=>x.id==="crestfield").accountStatus,"SUSPENDED");
  assert.equal((await call("/api/school",{name:"Blocked",city:"Accra"},owner.cookie)).status,423,"Active owner session is revoked immediately");
  assert.equal((await call("/api/login",{email:"ama@amastudio.test",password:"demo-access"})).status,423,"Suspended owner cannot sign in");
  const reactivated=await call("/api/admin/action",{action:"toggle_school",id:"crestfield"},admin.cookie);
  assert.equal(reactivated.data.admin.schools.find((x:any)=>x.id==="crestfield").accountStatus,"ACTIVE");
  const restoredOwner=await call("/api/login",{email:"ama@amastudio.test",password:"demo-access"});
  assert.equal(restoredOwner.status,200,"Reactivation restores sign in");
  const workspace=await call("/api/admin/action",{action:"toggle_workspace",id:"crestfield"},admin.cookie);
  assert.equal(workspace.data.admin.schools.find((x:any)=>x.id==="crestfield").workspaceStatus,"SUSPENDED");
  assert.equal((await call("/api/provision/retry",{},restoredOwner.cookie)).status,423,"Suspended workspace blocks owner provisioning access");
  const payment=await call("/api/admin/action",{action:"confirm_payment",id:1},admin.cookie);
  assert.equal(payment.data.admin.paymentEvents[0].status,"CONFIRMED");
  assert.equal((await call("/api/admin/action",{action:"toggle_school",id:"crestfield"},restoredOwner.cookie)).status,403);
  const configuredSignup=await call("/api/onboarding",{owner:"Yaw Nkrumah",email:`yaw-${Date.now()}@hill.edu.gh`,password:"secure-pass",school:"Hill School",city:"Tema",students:80,type:"Private School"});
  assert.equal(configuredSignup.data.school.monthlyPrice,549,"New onboarding uses persisted plan configuration");
  const act=(action:string,id:any,value?:any)=>call("/api/admin/action",{action,id,value},admin.cookie);
  const found=(data:any,id:string)=>data.admin.schools.find((x:any)=>x.id===id);
  const sika=(await call("/api/state",undefined,admin.cookie)).data.admin.schools.find((x:any)=>x.name==="Sika Studio"&&x.planId==="website");
  await call("/api/addons",{id:"setup",quantity:1},website.cookie);
  await call("/api/addons",{id:"storage",quantity:2},website.cookie);

  assert.equal((await call("/api/addons",{id:"social",quantity:1},website.cookie)).status,400,"Not on the Website plan");
  const moved=found((await act("change_plan",sika.id,"solo")).data,sika.id);
  assert.equal(moved.monthlyPrice,349,"A plan change sets the new price");
  assert.equal(moved.addOns.storage,2,"Storage carries over");
  assert.equal(moved.addOns.setup,1,"An open request survives a plan change");
  assert.equal((await act("change_plan",sika.id,"nope")).status,400);
  assert.ok(found((await act("extend_trial",sika.id,14)).data,sika.id).trialEnds>moved.trialEnds,"Trial moves later");
  assert.equal((await act("extend_trial",sika.id,999)).status,400);
  assert.equal(found((await act("add_note",sika.id,"Called about photos")).data,sika.id).notes[0].text,"Called about photos");
  assert.equal(found((await act("complete_request",sika.id,"setup")).data,sika.id).addOns.setup,0);
  assert.equal((await act("complete_request",sika.id,"setup")).status,400,"A request completes once");
  assert.equal((await call("/api/admin/action",{action:"change_plan",id:sika.id,value:"business"},website.cookie)).status,403,"Customers cannot administer");

  const social=await call("/api/addons",{id:"social",quantity:1},website.cookie);
  assert.equal(social.status,200,"Instagram and Messenger can be added on Solo");
  assert.equal(found((await act("complete_request",sika.id,"social")).data,sika.id).addOnsDone.social,true,"Connecting it keeps it billed");
  assert.equal((await act("complete_request",sika.id,"social")).status,400,"It is connected once");
  const priced=await call("/api/admin/config",{addOnId:"storage",price:45},admin.cookie);
  assert.equal(priced.data.admin.config.addOns[0].price,45);
  const solo=await call("/api/admin/config",{planId:"solo",price:320,storageGb:12},admin.cookie);
  assert.equal(solo.data.admin.config.plans.find((p:any)=>p.id==="solo").storageGb,12);
  assert.equal(found(solo.data,sika.id).monthlyPrice,349,"Existing customers keep their price");
  assert.equal((await call("/api/admin/config",{planId:"solo",price:-1},admin.cookie)).status,400);

  const newcomer=await call("/api/onboarding",{owner:"Efua Owusu",email:"efua@chop.test",school:"Efua Chop Bar",city:"Accra",students:1,type:"Food and drink",password:"a-long-password",planId:"solo"});
  const setup=(answers:any,finish=false)=>call("/api/setup",{answers,finish},newcomer.cookie);
  assert.equal((await setup({service:["Delivery"],tables:4})).data.setup.answers.tables,4,"A step saves on its own");
  assert.equal((await setup({},true)).status,400,"Cannot finish with questions open");
  assert.equal((await setup({shoots:["Weddings"]})).status,400,"Another template's question is refused");
  assert.equal((await setup({service:["Drive-through"]})).status,400,"Only listed options");
  assert.equal((await setup({tables:-1})).status,400);
  assert.equal((await setup({menu:[{name:"Jollof",price:0}]})).status,400,"A dish needs a price");
  const finished=await setup({menu:[{name:"Jollof",price:"45"},{name:"",price:""}],kitchen:"Printed tickets",payments:["Cash"],stock:"Yes",website:"Not now"},true);
  assert.ok(finished.data.setup.completedAt);
  assert.deepEqual(finished.data.setup.answers.menu,[{name:"Jollof",price:45}],"Blank rows are dropped");
  assert.equal((await setup({kitchen:""})).status,400,"A finished setup cannot lose a required answer");
  const seen=(await call("/api/state",undefined,admin.cookie)).data.admin.schools.find((x:any)=>x.name==="Efua Chop Bar");
  assert.equal(seen.setup.answers.stock,"Yes","Staff can read the answers");

  const createSite=(orgId:string,cookie=admin.cookie)=>call("/api/admin/site",{orgId},cookie);
  const settled=async(id:string)=>{for(let i=0;i<50;i++){const site=found((await call("/api/state",undefined,admin.cookie)).data,id);if(!site.provisioning.building)return site;await new Promise(r=>setTimeout(r,100))}throw new Error("Site setup never finished")};
  assert.equal((await createSite(seen.id,newcomer.cookie)).status,403,"Customers cannot create sites");
  assert.equal((await createSite(sika.id)).status,400,"Sites need finished setup answers");
  const started=await createSite(seen.id);
  assert.equal(started.status,202);
  assert.equal((await createSite(seen.id)).status,409,"One site at a time");
  const made=await settled(seen.id);
  assert.equal(made.provisioning.url,"http://efua-chop-bar.localhost:8000");
  assert.equal(made.provisioning.status,"READY");
  assert.equal((await call("/api/provision/retry",{},newcomer.cookie)).status,409,"The demo retry cannot touch a real site");
  assert.match(made.siteInvite,/update-password\?key=/,"The owner gets a link to choose a password");
  assert.ok(!(await call("/api/state",undefined,newcomer.cookie)).data.siteInvite,"The invite link stays with staff");
  await act("add_note",seen.id,"fail the next run");
  await createSite(seen.id);
  const broken=await settled(seen.id);
  assert.equal(broken.provisioning.status,"FAILED");
  assert.equal(broken.siteError,"Stopped while installing the apps.");
  assert.equal(broken.provisioning.url,made.provisioning.url,"An earlier site stays listed");
  const theirs=(await call("/api/state",undefined,newcomer.cookie)).data;
  assert.ok(!theirs.notes&&!theirs.siteError,"Staff notes and errors stay with staff");

  const speaker=await call("/api/onboarding",{owner:"Kwame Boadu",email:"kwame@speaks.test",school:"Boadu Speaks",city:"Accra",students:1,type:"Personal brand",password:"a-long-password",planId:"solo"});
  const talk=(answers:any,finish=false)=>call("/api/setup",{answers,finish},speaker.cookie);
  assert.equal((await talk({role:"Astronaut"})).status,400,"Only the listed roles are accepted");
  assert.equal((await talk({channels:["WhatsApp","Telegram"]})).status,400,"Only the listed channels are accepted");
  assert.equal((await talk({role:"Pastor or minister",booked:["Conferences"],deposit:"50%",team:"Just me",payments:["Mobile money"],channels:["WhatsApp","Email"],whatsapp:"Yes",website:"Not now"},true)).data.setup.answers.channels.length,2);
  const band=await call("/api/onboarding",{owner:"Esi Quaye",email:"esi@quayeband.test",school:"Quaye Live",city:"Accra",students:1,type:"Musicians and freelancers",password:"a-long-password",planId:"solo"});
  const play=(answers:any,finish=false)=>call("/api/setup",{answers,finish},band.cookie);
  assert.equal((await play({craft:["Astronaut"]})).status,400,"Only the listed crafts are accepted");
  assert.equal((await play({services:[{name:"Two-hour set",price:0}]})).status,400,"A rate needs a price");
  const booked=await play({craft:["Musician or band"],work:["Gigs and shows"],services:[{name:"Two-hour set",price:2500}],deposit:"30%",payments:["Mobile money"],channels:["WhatsApp"],whatsapp:"No",website:"Not now"},true);
  assert.deepEqual(booked.data.setup.answers.services,[{name:"Two-hour set",price:2500}]);
  const inn=await call("/api/onboarding",{owner:"Abena Frimpong",email:"abena@sunrise.test",school:"Sunrise Guest House",city:"Cape Coast",students:1,type:"Hotels and stays",password:"a-long-password",planId:"business"});
  const stay=(answers:any,finish=false)=>call("/api/setup",{answers,finish},inn.cookie);
  assert.equal((await stay({kind:"Castle"})).status,400,"Only the listed kinds of place are accepted");
  assert.equal((await stay({roomTypes:[{name:"Double",price:0}]})).status,400,"A room type needs a nightly rate");
  assert.equal((await stay({securityDeposit:-5})).status,400,"A security deposit cannot be negative");
  const rooms=await stay({kind:"Guest house",address:"12 Coast Road",securityDeposit:0,rooms:12,roomTypes:[{name:"Double",price:350}],booking:["Walk-in"],deposit:"30%",payments:["Mobile money"],food:"No",housekeeping:"Yes",website:"Not now"},true);
  assert.equal(rooms.data.setup.answers.rooms,12);
  assert.equal(rooms.data.setup.answers.address,"12 Coast Road");

  // Paystack billing, against a fake Paystack
  const payer=await call("/api/onboarding",{owner:"Yaw Pay",email:"yaw@pay.test",school:"Pay Studio",city:"Accra",type:"Creative services",password:"a-long-password",planId:"business"});
  assert.equal(payer.data.billing.enabled,true);
  const price=payer.data.school.monthlyPrice,pesewas=Math.round(price*100);
  assert.equal(payer.data.billing.amount,price);
  const checkout=await call("/api/billing/checkout",{},payer.cookie);
  assert.equal(checkout.status,200);
  assert.equal(checkout.data.url,"https://checkout.paystack.test/abc");
  const init=paystackCalls.find(c=>c.path==="/transaction/initialize")!.body;
  assert.equal(init.amount,pesewas,"Amount goes to Paystack in pesewas");
  assert.equal(init.plan,"PLN_fake");
  assert.equal(init.callback_url,"https://portal.test/app/billing");
  assert.equal((await call("/api/billing/checkout",{},owner.cookie)).status,200,"Another owner can start their own checkout");
  assert.equal((await call("/api/billing/checkout",{})).status,401,"Checkout needs a sign-in");
  const orgId=init.metadata.orgId;
  const send=async(event:any,key="sk_test_fake")=>{
    const raw=JSON.stringify(event);
    const response=await fetch(base+"/api/paystack/webhook",{method:"POST",headers:{"content-type":"application/json","x-paystack-signature":createHmac("sha512",key).update(raw).digest("hex")},body:raw});
    return {status:response.status,data:await response.json()};
  };
  const charge={event:"charge.success",data:{id:777,reference:"mk_x_1",amount:pesewas,currency:"GHS",paid_at:"2026-12-14T10:00:00Z",customer:{email:"yaw@pay.test"},metadata:{orgId}}};
  assert.equal((await send(charge,"wrong-key")).status,401,"A webhook signed with another key is refused");
  const unsigned=await fetch(base+"/api/paystack/webhook",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(charge)});
  assert.equal(unsigned.status,401,"An unsigned webhook is refused");
  assert.equal((await send(charge)).status,200);
  const paid=await call("/api/state",undefined,payer.cookie);
  assert.equal(paid.data.school.subscriptionStatus,"ACTIVE");
  assert.equal(paid.data.billing.lastPayment.amount,price);
  assert.equal((await send(charge)).data.duplicate,true,"A repeated delivery is ignored");
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.audit.filter((a:any)=>a.action.startsWith("Payment of")).length,1,"A repeated delivery records one payment");
  assert.equal((await send({event:"subscription.create",data:{id:5,subscription_code:"SUB_1",email_token:"tok_1",customer:{email:"yaw@pay.test",customer_code:"CUS_1"}}})).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.billing.subscribed,true);
  assert.equal(JSON.stringify(await call("/api/state",undefined,payer.cookie)).includes("tok_1"),false,"The Paystack token never reaches the browser");
  assert.equal((await send({event:"invoice.payment_failed",data:{id:9,customer:{email:"yaw@pay.test"}}})).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.school.subscriptionStatus,"PAST_DUE");
  assert.equal((await send({event:"charge.success",data:{id:778,reference:"mk_x_2",amount:pesewas,currency:"GHS",paid_at:"2026-12-15T10:00:00Z",customer:{email:"yaw@pay.test"},metadata:{orgId}}})).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.school.subscriptionStatus,"ACTIVE","A later payment clears the failure");
  assert.equal((await call("/api/subscription",{status:"CANCEL_AT_PERIOD_END"},payer.cookie)).status,200);
  const stop=paystackCalls.filter(c=>c.path==="/subscription/disable").pop()!.body;
  assert.deepEqual(stop,{code:"SUB_1",token:"tok_1"},"Cancelling stops the Paystack subscription");
  assert.equal((await send({event:"subscription.disable",data:{id:6,subscription_code:"SUB_1",customer:{email:"yaw@pay.test"}}})).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.school.subscriptionStatus,"CANCEL_AT_PERIOD_END","A cancel the owner chose keeps access to the end of the month");
  const stranger=await call("/api/billing/verify",{reference:"mk_"+orgId+"_1"},owner.cookie);
  assert.equal(stranger.status,403,"One business cannot claim another's payment");
  const own=await call("/api/billing/verify",{reference:`mk_${orgId}_42`},payer.cookie);
  assert.equal(own.status,200);
  assert.equal((await call("/api/billing/verify",{reference:"nope"},payer.cookie)).status,400);

  // AI website builder gateway, against a fake provider
  const designer=await call("/api/onboarding",{owner:"Ata Design",email:"ata@design.test",school:"Ata Design",city:"Accra",type:"Creative services",password:"a-long-password",planId:"business"});
  const ai=await call("/api/login",{email:"admin@makarios.com",password:"demo-access"});
  const designerId=(await call("/api/state",undefined,ai.cookie)).data.admin.schools.find((x:any)=>x.name==="Ata Design").id;
  const aiOrg=Object.keys((await call("/api/state",undefined,ai.cookie)).data.admin.schools.reduce((o:any,x:any)=>({...o,[x.id]:1}),{})).find(id=>id===designerId)!;
  assert.equal((await call("/api/admin/ai/credits",{orgId:aiOrg,credits:50},payer.cookie)).status,403,"Only an administrator adds credits");
  assert.equal((await call("/api/admin/ai/credits",{orgId:aiOrg,credits:1.5},ai.cookie)).status,400);
  assert.equal((await call("/api/admin/ai/credits",{orgId:aiOrg,credits:50},ai.cookie)).data.credits,50);
  assert.equal((await call("/api/admin/ai/key",{orgId:aiOrg},payer.cookie)).status,403,"Only an administrator issues keys");
  const {key}=(await call("/api/admin/ai/key",{orgId:aiOrg},ai.cookie)).data;
  assert.match(key,/^mkai_/);
  const gateway=(path:string,key:string|undefined,body?:unknown)=>fetch(base+path,{method:body?"POST":"GET",headers:{"content-type":"application/json",...(key?{authorization:`Bearer ${key}`}:{})},body:body?JSON.stringify(body):undefined});
  assert.equal((await gateway("/v1/key/balance","mkai_wrong")).status,401,"An unknown key is refused");
  assert.equal((await gateway("/openai/v1/models",undefined)).status,401,"No key is refused");
  assert.deepEqual(await (await gateway("/v1/key/balance",key)).json(),{balance:50,spent:0});
  assert.deepEqual((await (await gateway("/openai/v1/models",key)).json()).data.map((m:any)=>m.id),["claude-test"]);
  const ask=(extra:any={})=>gateway("/openai/v1/chat/completions",key,{model:"claude-test",messages:[{role:"user",content:"hi"}],...extra});
  assert.equal((await ask({model:"something-pricey"})).status,400,"Only listed models are served");
  const plain=await ask();
  assert.equal(plain.status,200);
  assert.equal((await plain.json()).choices[0].message.content,"hello");
  // 1000 tokens in at $3 and 500 out at $15 per million is $0.0105, so 2 credits at 100 credits a dollar
  assert.deepEqual(await (await gateway("/v1/key/balance",key)).json(),{balance:48,spent:2});
  assert.equal(aiCalls.at(-1).auth,"Bearer upstream-secret","The provider key is the portal's, never the site's");
  const streamed=await ask({stream:true});
  assert.match(await streamed.text(),/\[DONE\]/);
  assert.equal(aiCalls.at(-1).body.stream_options.include_usage,true,"Streaming asks the provider for usage");
  // 2000 in and 1000 out is $0.021, so 3 credits
  assert.deepEqual(await (await gateway("/v1/key/balance",key)).json(),{balance:45,spent:5});
  assert.equal((await call("/api/admin/ai/credits",{orgId:aiOrg,credits:-45},ai.cookie)).data.credits,0);
  const empty=await ask();
  assert.equal(empty.status,402,"An empty balance stops the request");
  assert.match((await empty.json()).error.message,/out of credit/);
  assert.equal(aiCalls.length,2,"The empty request never reached the provider");
  assert.equal((await call("/api/state",undefined,designer.cookie)).data.billing.ai.credits,0);
  const big=await gateway("/openai/v1/chat/completions",key,{model:"claude-test",messages:[{role:"user",content:"x".repeat(200000)}]});
  assert.equal(big.status,402,"A large prompt is read, not rejected as too big");
  // monthly allowance: only a paid business gets its plan's credits
  assert.equal((await send({event:"charge.success",data:{id:779,reference:"mk_x_3",amount:pesewas,currency:"GHS",paid_at:new Date().toISOString(),customer:{email:"yaw@pay.test"},metadata:{orgId}}})).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.billing.ai.credits,800,"A paid Business plan has 800 credits this month");

  // team limits, the social inbox and credit packs
  const invite5=(n:number)=>call("/api/team",{name:`Mate ${n}`,email:`mate${n}@pay.test`},payer.cookie);
  for(const n of [1,2,3,4])assert.equal((await invite5(n)).status,200);
  assert.equal((await invite5(5)).status,403,"Business stops at 5 people, counting the owner");
  const withSocial=await call("/api/addons",{id:"social",quantity:1},payer.cookie);
  assert.equal(withSocial.data.billing.amount,price,"Instagram and Messenger cost nothing extra on Business");
  assert.equal((await call("/api/addons",{id:"credits",quantity:1},payer.cookie)).data.billing.amount,price,"A credit pack is not a monthly charge");
  assert.equal((await call("/api/admin/action",{action:"complete_request",id:orgId,value:"credits"},ai.cookie)).status,200);
  assert.equal((await call("/api/state",undefined,payer.cookie)).data.billing.ai.credits,1300,"Marking the pack done adds its 500 credits");
  // one sign-in: only the owner of a built site gets a pass, and the site can check it
  assert.equal((await call("/api/site/pass",{})).status,401,"A pass needs a session");
  assert.equal((await call("/api/site/pass",{},ai.cookie)).status,403,"Staff get no pass");
  assert.equal((await call("/api/site/pass",{},payer.cookie)).status,409,"No pass before the site exists");
  const efua=await call("/api/login",{email:"efua@chop.test",password:"a-long-password"});
  const pass=await call("/api/site/pass",{},efua.cookie);
  assert.equal(pass.status,200);
  const target=new URL(pass.data.url);
  assert.equal(target.origin,"http://efua-chop-bar.localhost:8000");
  assert.equal(target.pathname,"/api/method/makarios_core.sso.login");
  const token=target.searchParams.get("token")!,sso=(await call("/api/state",undefined,ai.cookie)).data.admin.schools.find((x:any)=>x.name==="Efua Chop Bar").id;
  // the site's own reader, in Python, has to accept what the portal signs
  const read=spawnSync("python3",["-c","import sys,time,json;from makarios_core.passes import read_pass;d=read_pass(sys.argv[1],sys.argv[2],sys.argv[3],time.time());print(json.dumps(d))",token,ssoSecret("test-secret",sso),"efua-chop-bar.localhost"],{env:{...process.env,PYTHONPATH:"../apps/makarios_core"},encoding:"utf8"});
  assert.equal(JSON.parse(read.stdout).email,"efua@chop.test",read.stderr);
  console.log("Makarios behavioral checks passed");
}finally{
  server.kill("SIGTERM");fakePaystack.close();fakeUpstream.close();
  if(fs.existsSync(dbPath))fs.unlinkSync(dbPath);
}