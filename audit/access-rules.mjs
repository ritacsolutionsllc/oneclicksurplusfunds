import fs from 'fs';
const dry=process.argv[2]!=='write';const only=process.argv[3];
const TM=JSON.stringify({"data.team_id":"{{user.data.team_id}}"});
const role=r=>({user_condition:{"data.team_role":r}});
const own={"data.team_id":"{{user.email}}"};
const teamRead={$and:[JSON.parse(TM),{$or:['owner','manager','va','viewer'].map(role)}]};
let n=0;
for(const f of fs.readdirSync('base44/entities')){
 if(only&&f!==only+'.jsonc')continue;
 const p='base44/entities/'+f,t=fs.readFileSync(p,'utf8');if(!t.includes('user.data.team_id'))continue;
 const o=JSON.parse(t);const log=[];
 for(const op of ['read','update','delete']){
  const r=o.rls?.[op];if(!r?.$or)continue;
  const out=[];let hit=false;
  for(const c of r.$or){
   if(JSON.stringify(c)===TM){out.push(own,teamRead);hit=true}
   else if(c.$and&&JSON.stringify(c).includes('user.data.team_id')){ if(JSON.stringify(c.$and[0])!==TM)throw f; out.push(own,c);hit=true}
   else out.push(c)}
  if(hit&&!r.$or.some(c=>JSON.stringify(c)===JSON.stringify(own))){o.rls[op]={$or:out};log.push(op)}
 }
 if(JSON.stringify(o.rls).split('"data.team_id":"{{user.data.team_id}}"').length-1!==log.length)console.log('CHECK',f);
 console.log(f,log.join());n++;
 if(!dry)fs.writeFileSync(p,JSON.stringify(o,null,2)+(t.endsWith('\n')?'\n':''));
}
console.log(n);
