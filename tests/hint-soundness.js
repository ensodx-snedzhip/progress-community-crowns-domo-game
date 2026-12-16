const fs=require('fs');
function el(){return {style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},dataset:{},addEventListener(){},querySelector(){return el()},querySelectorAll(){return []},appendChild(){},setAttribute(){},value:'8',innerHTML:'',textContent:'',hidden:true};}
global.window={addEventListener(){}};global.document={getElementById:()=>el(),createElement:()=>el()};
global.localStorage={getItem(){return null},setItem(){}};
let src=fs.readFileSync(require('path').join(__dirname,'..','domo-app','app.js'),'utf8').replace("window.__crowns = { generate: generate, solve: solve };","window.__crowns = { generate: generate, solve: solve, nextHint: nextHint };");
eval(src);
const {generate,nextHint}=window.__crowns;
const stats={};
for(const n of [6,7,8,9]) for(let s=1;s<=60;s++){
  const p=generate(n,s*104729+n); const st={n,regions:p.regions,solution:p.solution,marks:new Array(n*n).fill(0)};
  // random wrong moves sometimes, to test the repair rules
  if(s%5==0){ st.marks[(p.solution[0]+2)%n]=2; }
  if(s%7==0){ st.marks[n+p.solution[1]]=1; }
  let steps=0;
  while(true){
    const crowns=st.marks.filter(m=>m===2).length;
    const done=p.solution.every((c,r)=>st.marks[r*n+c]===2) && crowns===n; if(done) break;
    const h=nextHint(st); if(!h) throw 'no hint';
    stats[h.kind+':'+h.msg.slice(0,22)]=(stats[h.kind+':'+h.msg.slice(0,22)]||0)+1;
    for(const x of h.cells){
      if(h.kind==='x'){ if(p.solution[(x/n)|0]===x%n) throw 'X ON SOLUTION '+h.msg; st.marks[x]=1; }
      else if(h.kind==='crown'){ if(p.solution[(x/n)|0]!==x%n) throw 'BAD CROWN'; st.marks[x]=2; }
      else st.marks[x]=0;
    }
    if(++steps>500) throw 'loop';
  }
}
console.log(Object.entries(stats).sort((a,b)=>b[1]-a[1]).map(x=>x[1]+'  '+x[0]).join('\n'));
process.exit(0);
