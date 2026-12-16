const test = require("node:test");
const assert = require("node:assert/strict");
const { parseProfile, publicProfile, projectRecruiter } = require("./services/recruiterProfile");
const Project = require("./models/Project");
const User = require("./models/User");
const { updateProfile } = require("./controllers/userController");

test("public fields are trimmed and links normalized", () => {
  assert.deepEqual(parseProfile({ title: " Lead ", linkedin:"linkedin.com/in/demo/?source=test", email:"hidden@example.org" }),
    { title:"Lead", organization:"", about:"", linkedin:"https://www.linkedin.com/in/demo" });
});
test("optional fields may be cleared", () => {
  assert.deepEqual(parseProfile({}), {title:"", organization:"", about:"", linkedin:""});
});
test("reject invalid profile fields and links", () => {
  for (const input of [{ about:"a".repeat(401) }, {title:[]}, { organization:"a".repeat(101) },
    { linkedin:"https://linkedin.com.example.org/in/demo" }, {linkedin:"javascript:alert(1)"}, []]) {
    assert.throws(() => parseProfile(input));
  }
});
test("Mongoose retains a saved profile without exposing private fields", async t => {
  const user = new User({ name:"Demo Lead", role:"recruiter", email:"lead@example.org",
    password:"hidden", emailVerifiedAt:new Date(), createdAt:new Date(), recruiterProfile:parseProfile({about:"Hello"}) });
  await user.validate();
  t.mock.method(Project, "countDocuments", async q => {
    assert.equal(String(q.createdBy),String(user._id));
    return 2;
  });
  const view = await publicProfile(User.hydrate(user.toObject()));
  assert.equal(view.about,"Hello");
  assert.equal(view.projectCount,2);
  assert.equal(view.emailVerified,true);
  for (const key of ["email","_id","password","emailVerifiedAt","resumeUrl"]) assert.ok(!(key in view));
});
test("older accounts don't receive a verification badge automatically", async t => {
  t.mock.method(Project,"countDocuments",async()=>0);
  assert.equal((await publicProfile({ name:"Existing" })).emailVerified,false);
});
function response() {
  return { code:200, status(n){this.code=n;return this;}, json(body){this.body=body;} };
}
test("student cannot write recruiter fields", async t=>{
  t.mock.method(User,"findById",async()=>({role:"student"}));
  const res=response();
  await updateProfile({body:{recruiterProfile:{title:"Lead"}},user:{id:"student"}},res);
  assert.equal(res.code,403);
});
test("project owner determines which recruiter is shown",async t=>{
  const id="0123456789abcdef01234567";
  t.mock.method(Project,"findById",key=>({select:async()=>key===id?{createdBy:"owner"}:null}));
  t.mock.method(User,"findOne",filter=>({select:async()=>{
    assert.deepEqual(filter,{_id:"owner",role:"recruiter"});
    return { name:"Project owner",email:"private@example.org" };
  }}));
  t.mock.method(Project,"countDocuments",async()=>1);
  const res=response();
  await projectRecruiter({params:{id}},res);
  assert.equal(res.body.profile.name,"Project owner");
  assert.ok(!("email" in res.body.profile));
  for (const key of ["invalid", "a".repeat(24)]) {
    const missing=response();
    await projectRecruiter({params:{id:key}},missing);
    assert.equal(missing.code,404);
  }
});
