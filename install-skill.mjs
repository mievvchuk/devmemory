// Run the library in a child process so Node and Skills see the same home,
// even when setup is testing an isolated user profile.
import {installSkills,version} from 'skills';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
const registry=JSON.parse(readFileSync(new URL('./web/agents.json',import.meta.url)));
const agents=process.argv.slice(2);
if (version!==registry.version || !agents.length || agents.some(id=>!registry.agents.some(a=>a.id===id))) {
  throw Error('Invalid Skills version or target.');
}
const result=await installSkills(join(import.meta.dirname,'skills/devmemory'),{
  cwd:import.meta.dirname,scope:'global',skills:['devmemory'],agents,
  mode:'copy',telemetry:false,symlinks:'reject',duplicates:'error'
});
if(result.failed.length) throw Error(result.failed.map(item=>item.message).join('\n'));
