const checkDomain = require('./services/mailDomain').acceptsMail;
const domain = require("./services/mailDomain");
const mail = require("./services/mail");
const test = require("node:test");
const assert = require("node:assert/strict");
const { sendCode } = require("./services/emailCode");
const { signup } = require("./controllers/authController");
const { updateProfile } = require("./controllers/userController");
const User = require("./models/User");
const Challenge = require("mongoose").model("EmailChallenge");
const body = { name:"Example", email:"sample@example.org", password:"demoPass1234567", role:"student" };
Object.assign(process.env, { JWT_SECRET:"test-only", GMAIL_USER:"test@example.org", GMAIL_APP_PASSWORD:"abcdefghijklmnop" });

async function run(handler, fields={}, id) {
  const res = { code:200, status(n){ this.code=n; return this; }, json(data){ this.data=data; } };
  await handler({body:{...body,...fields}, user:id && {id}},res);
  return res.code;
}

let row, code, created, delivery, profile;
test.beforeEach(t=>{
  t.mock.method(domain,"acceptsMail",async()=>true);
  t.mock.method(User,"exists",async()=>null);
  row=code=created=null;
  delivery=true;
  profile={_id:"abc",email:"old@example.org",save:async()=>{}};
  t.mock.method(mail,"send",async opts=>{
    code=opts.text.match(/\b\d{6}\b/)[0];
    if (!delivery) throw new Error("test failure");
  });
  t.mock.method(Challenge,"deleteOne",async q=>{ if(row?.digest===q.digest)row=null; });
  t.mock.method(User,"findOne",async()=>null);
  t.mock.method(User,"findById",async()=>profile);
  t.mock.method(User,"create",async data=>created=data);
  function eligible(q){
    return row && row._id===q._id && row.expiresAt>q.expiresAt.$gt && row.attempts<q.attempts.$lt;
  }
  t.mock.method(Challenge,"updateOne",async(q,u)=>{
    if(u.$set){
      if(row && row.sentAt>q.sentAt.$lte) throw {code:11000};
      row={_id:q._id,...u.$set};
    }else if(eligible(q)&&row.digest!==q.digest.$ne)row.attempts+=u.$inc.attempts;
  });
  t.mock.method(Challenge,"findOneAndDelete",async q=>{
    if(!eligible(q)||row.digest!==q.digest)return null;
    const saved=row;row=null;return saved;
  });
});
test("no code cannot register", async()=>{
  assert.equal(await run(signup),400); assert.equal(created,null);
});
test("verified registration consumes the code",async()=>{
  assert.equal(await run(sendCode),200);
  assert.equal(await run(signup,{code}),201);
  assert.ok(created.emailVerifiedAt);
  assert.equal(await run(signup,{code}),400);
});
test("wrong inbox and expired codes fail",async()=>{
  await run(sendCode);
  assert.equal(await run(signup,{email:"another@example.org",code}),400);
  row.expiresAt=new Date(0);
  assert.equal(await run(signup,{code}),400);
});
test("resend cooldown and attempt limit",async()=>{
  await run(sendCode);
  assert.equal(await run(sendCode),429);
  for(let i=0;i<5;i++)assert.equal(await run(signup,{code:"000000"}),400);
  assert.equal(await run(signup,{code}),400);
});
test("delivery failure does not register",async()=>{
  delivery=false;assert.equal(await run(sendCode),503);assert.equal(row,null);assert.equal(created,null);
});
test("email change requires the right account and purpose",async()=>{
  await run(sendCode,{},"abc");
  assert.equal(await run(signup,{code}),400);
  assert.equal(await run(updateProfile,{code},"xyz"),400);
  assert.equal(profile.email,"old@example.org");
  assert.equal(await run(updateProfile,{code},"abc"),200);
  assert.equal(profile.email,body.email);
});

test("unknown mail domain stops signup and email changes before storing or mailing",async()=>{
  domain.acceptsMail.mock.mockImplementation(async()=>false);
  for(const id of [undefined,"abc"]) assert.equal(await run(sendCode,{},id),400);
  assert.equal(row,null);
  assert.equal(mail.send.mock.callCount(),0);
});
test("temporary DNS outage asks for retry",async()=>{
  domain.acceptsMail.mock.mockImplementation(async()=>{throw Error("timeout")});
  assert.equal(await run(sendCode),503);
  assert.equal(row,null);
});
test("existing account skips mail and signup response stays neutral",async()=>{
  const res={json(data){this.data=data}};
  User.exists.mock.mockImplementation(async()=>({_id:"existing"}));
  await sendCode({body},res);
  const neutral=res.data.message;
  assert.match(neutral,/Check your email for a 6-digit verification code/);
  assert.equal(await run(sendCode,{},"abc"),409);
  assert.equal(mail.send.mock.callCount(),0);
  User.exists.mock.mockImplementation(async()=>null);
  await sendCode({body},res);
  assert.equal(res.data.message,neutral);
  assert.equal(mail.send.mock.callCount(),1);
});
test("DNS handles MX, null MX, nonexistent domains, address fallback and timeout",async()=>{
  const check=checkDomain;
  const fail=code=>async()=>{throw Object.assign(Error(),{code})};
  const dns={resolveMx:async()=>[{exchange:"mx.test"}],resolve4:async()=>["192.0.2.1"],resolve6:fail("ENODATA")};
  assert.equal(await check("test.org",dns),true);
  dns.resolveMx=async()=>[{exchange:"."}];
  assert.equal(await check("test.org",dns),false);
  dns.resolveMx=fail("ENOTFOUND");
  assert.equal(await check("test.org",dns),false);
  dns.resolveMx=fail("ENODATA");
  assert.equal(await check("test.org",dns),true);
  dns.resolve4=fail("ETIMEOUT");
  await assert.rejects(check("test.org",dns),{code:"ETIMEOUT"});
});

