const test = require('node:test')
const assert = require('node:assert/strict')
const {calculateMatchingScore: score} = require('./utils/matchingEngine')
test('aliases, deduplication and missing skills',()=>{
  const result=score({developer:{skills:['React.js','react']},project:{requiredSkills:['React','Node.js']}})
  assert.equal(result.breakdown.skills,50)
  assert.deepEqual(result.missingSkills,['node'])
  assert.deepEqual(result.matchedSkills,['react'])
})
test('reject invalid weighting',()=>assert.throws(()=>score({developer:{},project:{matchingWeights:{skills:90}}}),/100/))
test('skills-only weighting',()=>assert.equal(score({developer:{skills:['Node']},project:{requiredSkills:['NodeJS'],matchingWeights:{skills:100,projects:0,experience:0,availability:0,communication:0}}}).score,100))
function check(handler,req,status){
  return new Promise((resolve,reject)=>{
    const res={status(n){this.code=n;return this},json(){try{assert.equal(this.code,status);resolve()}catch(e){reject(e)}}}
    Promise.resolve(handler(req,res,()=>reject(Error('Unexpected pass')))).catch(reject)
  })
}
for (const group of ['project','application','user','auth']){
  const router=require('./routes/'+group+'Routes')
  for(const {route} of router.stack){
    const handler=route.stack[0].handle
    if(handler===require('./middleware/authMiddleware')){
      test(group+' '+Object.keys(route.methods)+' '+route.path+' requires login',()=>check(handler,{headers:{}},401))
    }
  }
}
for(const name of ['login','signup'])test('reject empty '+name,()=>check(require('./controllers/authController')[name],{body:{}},400))
for(const [guard,role] of [['isStudent','recruiter'],['isRecruiter','student']])test(guard+' rejects '+role,()=>check(require('./middleware/roleMiddleware')[guard],{user:{role}},403))
