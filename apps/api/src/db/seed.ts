import { getDbClient } from './client.js';
const pool = getDbClient(); if (!pool) throw new Error('DATABASE_URL required');
await pool.query("insert into organizations(name,slug,status) select 'Default Organization','default-organization','active' where not exists (select 1 from organizations)");
const schools = Array.from({length:17}, (_,i)=>({key:`school-${i+1}`, name:`Design School ${i+1}`}));
for (const s of schools) await pool.query('insert into design_schools(key,name,description) values($1,$2,$3) on conflict (key) do update set name=excluded.name', [s.key,s.name,'Seeded design school']);
console.log('seed complete');
await pool.end();
