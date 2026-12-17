const domain = require("./services/mailDomain");
const test = require("node:test");
const assert = require("node:assert/strict");
const nodemailer = require("nodemailer");
const mail = require("./services/mail");
const { sendCode } = require("./services/emailCode");
const { requestReset } = require("./controllers/passwordResetController");
const { deliverSelectionEmails } = require("./services/selectionEmail");
const Challenge = require("mongoose").model("EmailChallenge");
const User = require("./models/User");
const Application = require("./models/Application");
const body = { email: "person@example.org" };
const res = { set(){}, status(n){ this.code=n; return this; }, json(data){ this.data=data; } };
const stream = nodemailer.createTransport({ streamTransport: true, buffer: true });
let messages;
test.beforeEach(t => {
  t.mock.method(domain,"acceptsMail",async()=>true);
  t.mock.method(User,"exists",async()=>null);
  messages = [];
  Object.assign(process.env,{GMAIL_USER:"sender@example.org",GMAIL_APP_PASSWORD:"abcd efgh ijkl mnop",JWT_SECRET:"test",CLIENT_URL:"http://localhost:5173"});
  t.mock.method(nodemailer, "createTransport", options => {
    assert.equal(options.host, "smtp.gmail.com");
    assert.equal(options.port,465);
    assert.equal(options.secure,true);
    assert.equal(options.auth.pass,"abcdefghijklmnop");
    return {sendMail: async payload => {
      const result = await stream.sendMail(payload);
      assert.deepEqual(result.envelope.to,[body.email]);
      assert.equal(result.envelope.from,"sender@example.org");
      messages.push(result.message.toString().replace(/=\r?\n/g,"").replaceAll("=3D","="));
      return result;
    }};
  });
});
test("missing app password blocks delivery before storing a code",async()=>{
  process.env.GMAIL_APP_PASSWORD="";
  await sendCode({body},res);
  assert.equal(res.code, 503);
  assert.equal(res.data.reason, undefined);
  assert.equal(messages.length,0);
});
test("signup and email changes use distinct Gmail messages",async t=>{
  t.mock.method(Challenge,"updateOne",async()=>({}));
  await sendCode({body},res);
  await sendCode({body,user:{id:"demo"}},res);
  assert.match(messages[0],/create a DevMatch account is [0-9]{6}/);
  assert.match(messages[1],/change your DevMatch email is [0-9]{6}/);
});
test("password reset includes client link",async t=>{
  t.mock.method(User,"findOneAndUpdate",async()=>body);
  await requestReset({body},res);
  assert.match(messages[0],/localhost:5173\/reset-password#token=[\w-]{43}/);
});
for(const status of ["Accepted","Rejected"])test(status+" decision sends and records delivery",async t=>{
  let queued=true,recorded=false;
  t.mock.method(Application,"findOneAndUpdate",()=>({select:async()=>{
    if (!queued)return null;
    queued=false;
    return {id:"demo",selectionEmail:{to:body.email,projectTitle:"Garden",status,decisionId:"demo"}};
  }}));
  t.mock.method(Application,"updateOne",async()=>{recorded=true;});
  await deliverSelectionEmails();
  assert.ok(recorded);
  assert.equal(messages.length,1);
  assert.ok(messages[0].includes("application was "+status.toLowerCase()));
  assert.ok(messages[0].includes("Garden"));
});
test("Gmail error categories do not reveal credentials",()=>{
  assert.equal(mail.reason({code:"EAUTH"}),"GMAIL_AUTH_FAILED");
  assert.equal(mail.reason({code:"ETIMEDOUT"}),"GMAIL_CONNECTION_FAILED");
});
