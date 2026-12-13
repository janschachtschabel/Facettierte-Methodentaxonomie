import fs from 'node:fs';
const gold=JSON.parse(fs.readFileSync('evaluation/process-planning/gold/process-gold-300-v0.1.json','utf8'));
const approaches=JSON.parse(fs.readFileSync('data/fmt4/ansatzregister.json','utf8')).ansaetze;
const patterns=JSON.parse(fs.readFileSync('data/fmt4/ablaufmuster.json','utf8')).muster;
const chains=JSON.parse(fs.readFileSync('data/ketten.json','utf8'));
const A=new Map(approaches.map(x=>[x.id,x.art])); const P=new Set(patterns.map(x=>x.id)); const C=new Set(chains.map(x=>x.id));
const errors=[]; const ids=new Set();
for(const c of gold.cases){const g=c.gold_candidate;if(ids.has(c.scenario_id))errors.push('duplicate '+c.scenario_id);ids.add(c.scenario_id);
if(g.didactic_approach_id&&A.get(g.didactic_approach_id)!=='approach_family')errors.push(c.scenario_id+': invalid approach family');
for(const id of g.cross_cutting_principles)if(A.get(id)!=='principle')errors.push(c.scenario_id+': invalid principle '+id);
for(const id of g.educational_task_ids||[])if(A.get(id)!=='education_task')errors.push(c.scenario_id+': invalid education task '+id);
for(const id of g.frame_ids)if(A.get(id)!=='frame')errors.push(c.scenario_id+': invalid frame '+id);
if(g.chain_id&&!C.has(g.chain_id))errors.push(c.scenario_id+': unknown chain '+g.chain_id);
if(g.ablaufmuster_id&&!P.has(g.ablaufmuster_id))errors.push(c.scenario_id+': unknown pattern '+g.ablaufmuster_id);
if(g.chain_id&&!g.phase_sequence.length)errors.push(c.scenario_id+': missing phase sequence');
if(g.annotation_status!=='draft_rule_based_unreviewed'||g.human_review_required!==true)errors.push(c.scenario_id+': invalid review status');
if(Object.keys(g).some(k=>/method/i.test(k)))errors.push(c.scenario_id+': method field leaked');}
if(gold.cases.length!==300||ids.size!==300)errors.push('expected 300 unique cases');
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('OK: 300 unique cases; taxonomy IDs valid; method selection excluded; all annotations flagged for review.');