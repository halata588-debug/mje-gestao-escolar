import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
const {Pool}=pg, app=express();
if(!process.env.DATABASE_URL||!process.env.JWT_SECRET) throw new Error('Configure DATABASE_URL e JWT_SECRET.');
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==='disable'?false:{rejectUnauthorized:false}});
const roles=['admin','direccao','secretaria','professor','tesouraria','consulta'];
const perms={admin:['*'],direccao:['students:read','classes:read','teachers:read','pedagogy:read','finance:read','reports:read'],secretaria:['students:*','classes:*','teachers:read'],professor:['students:read','classes:read','pedagogy:*'],tesouraria:['students:read','finance:*','reports:finance'],consulta:['students:read','classes:read','teachers:read','pedagogy:read','finance:read','reports:read']};
app.use(helmet()); app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||true})); app.use(express.json({limit:'2mb'}));
const auth=(req,res,next)=>{try{req.user=jwt.verify((req.headers.authorization||'').replace(/^Bearer\s+/i,''),process.env.JWT_SECRET);next()}catch{return res.status(401).json({error:'Sessão inválida ou expirada.'})}};
const allow=p=>(req,res,next)=>{const a=perms[req.user.role]||[];if(a.includes('*')||a.includes(p)||a.includes(p.split(':')[0]+':*'))return next();res.status(403).json({error:'Sem autorização.'})};
app.get('/api/health',async(_q,s)=>{try{await pool.query('SELECT 1');s.json({status:'ok',database:'connected'})}catch{s.status(503).json({status:'error',database:'unavailable'})}});
app.post('/api/auth/login',async(q,s)=>{const {email,password}=q.body||{};if(!email||!password)return s.status(400).json({error:'Informe email e palavra-passe.'});const r=await pool.query('SELECT id,name,email,password_hash,role,active FROM users WHERE lower(email)=lower($1)',[email]);const u=r.rows[0];if(!u||!u.active||!await bcrypt.compare(password,u.password_hash))return s.status(401).json({error:'Credenciais inválidas.'});const token=jwt.sign({sub:u.id,name:u.name,email:u.email,role:u.role},process.env.JWT_SECRET,{expiresIn:'8h'});s.json({token,user:{id:u.id,name:u.name,email:u.email,role:u.role,permissions:perms[u.role]}})});
app.get('/api/auth/me',auth,(q,s)=>s.json({user:q.user,permissions:perms[q.user.role]||[]}));
app.post('/api/users',auth,allow('users:write'),async(q,s)=>{const {name,email,password,role}=q.body||{};if(!name||!email||!password||password.length<10||!roles.includes(role))return s.status(400).json({error:'Dados inválidos; palavra-passe mínima de 10 caracteres.'});try{const hash=await bcrypt.hash(password,12),r=await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role,active',[name,email,hash,role]);s.status(201).json(r.rows[0])}catch(e){if(e.code==='23505')return s.status(409).json({error:'Email já registado.'});throw e}});
app.get('/api/users',auth,allow('users:write'),async(_q,s)=>s.json((await pool.query('SELECT id,name,email,role,active,created_at FROM users ORDER BY name')).rows));
app.patch('/api/users/:id/active',auth,allow('users:write'),async(q,s)=>{const r=await pool.query('UPDATE users SET active=$1 WHERE id=$2 RETURNING id,name,email,role,active',[!!q.body.active,q.params.id]);if(!r.rowCount)return s.status(404).json({error:'Utilizador não encontrado.'});s.json(r.rows[0])});
app.get('/api/data/:module',auth,async(q,s)=>{const readable={admin:['students','teachers','pedagogy','finance','settings'],direccao:['students','teachers','pedagogy','finance','settings'],secretaria:['students','teachers','settings'],professor:['students','pedagogy','settings'],tesouraria:['students','finance'],consulta:['students','teachers','pedagogy','finance','settings']};if(!(readable[q.user.role]||[]).includes(q.params.module))return s.status(403).json({error:'Sem autorização para consultar este módulo.'});const r=await pool.query('SELECT record_key,payload,updated_at FROM school_data WHERE module=$1 ORDER BY record_key',[q.params.module]);s.json(r.rows)});
app.put('/api/data/:module/:key',auth,async(q,s)=>{const m=q.params.module,owner={students:'secretaria',classes:'secretaria',teachers:'secretaria',pedagogy:'professor',finance:'tesouraria',settings:'admin'}[m];if(!owner||!(q.user.role==='admin'||q.user.role===owner))return s.status(403).json({error:'Sem autorização para editar este módulo.'});const r=await pool.query('INSERT INTO school_data(module,record_key,payload,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT(module,record_key) DO UPDATE SET payload=EXCLUDED.payload,updated_by=EXCLUDED.updated_by,updated_at=now() RETURNING module,record_key,payload,updated_at',[m,q.params.key,q.body,q.user.sub]);await pool.query('INSERT INTO audit_log(user_id,action,module,record_key) VALUES($1,$2,$3,$4)',[q.user.sub,'upsert',m,q.params.key]);s.json(r.rows[0])});
app.get('/api/audit',auth,allow('users:write'),async(_q,s)=>s.json((await pool.query('SELECT a.*,u.name AS user_name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 300')).rows));
app.use((e,_q,s,_n)=>{console.error(e);s.status(500).json({error:'Erro interno do servidor.'})});
const schemaSql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(schemaSql);
console.log('Esquema da base de dados verificado.');

const recoveryEmail = process.env.ADMIN_RECOVERY_EMAIL;
const recoveryPassword = process.env.ADMIN_RECOVERY_PASSWORD;
const recoveryOnceId = process.env.ADMIN_RECOVERY_ONCE_ID;
if (recoveryEmail || recoveryPassword || recoveryOnceId) {
  if (!recoveryEmail || !recoveryPassword || recoveryPassword.length < 16 || !recoveryOnceId) {
    throw new Error('Reposição de administrador incompleta; confirme as variáveis ADMIN_RECOVERY_*.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('CREATE TABLE IF NOT EXISTS admin_recovery_runs (recovery_id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
    const prior = await client.query('SELECT recovery_id FROM admin_recovery_runs WHERE recovery_id=$1', [recoveryOnceId]);
    if (prior.rowCount === 0) {
      const hash = await bcrypt.hash(recoveryPassword, 12);
      const existing = await client.query('SELECT id FROM users WHERE lower(email)=lower($1) FOR UPDATE', [recoveryEmail]);
      if (existing.rowCount) {
        await client.query("UPDATE users SET password_hash=$1, role='admin', active=TRUE WHERE id=$2", [hash, existing.rows[0].id]);
      } else {
        await client.query("INSERT INTO users(name,email,password_hash,role,active) VALUES('Administrador MJE',$1,$2,'admin',TRUE)", [recoveryEmail, hash]);
      }
      await client.query('INSERT INTO admin_recovery_runs(recovery_id) VALUES($1)', [recoveryOnceId]);
      console.log('Reposição única da conta de administrador concluída.');
    } else {
      console.log('Reposição única de administrador já aplicada; nenhuma alteração repetida.');
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}


const bootstrapName = process.env.BOOTSTRAP_ADMIN_NAME;
const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
const bootstrapConfigured = [bootstrapName, bootstrapEmail, bootstrapPassword].some(Boolean);
if (bootstrapConfigured) {
  if (!bootstrapName || !bootstrapEmail || !bootstrapPassword || bootstrapPassword.length < 12) {
    throw new Error('Configuração inicial incompleta: defina nome, email e palavra-passe com pelo menos 12 caracteres.');
  }
  const existingAdmin = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
  if (existingAdmin.rowCount === 0) {
    const passwordHash = await bcrypt.hash(bootstrapPassword, 12);
    await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING", [bootstrapName, bootstrapEmail, passwordHash]);
    const createdAdmin = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
    if (createdAdmin.rowCount === 0) throw new Error('Não foi possível criar o administrador inicial; confirme se o email já está registado.');
    console.log('Administrador inicial criado. Remova agora as variáveis BOOTSTRAP_ADMIN_* do Render.');
  } else {
    console.log('Administrador já existe; configuração inicial ignorada. Remova as variáveis BOOTSTRAP_ADMIN_* do Render.');
  }
}
app.listen(Number(process.env.PORT||3000),()=>console.log('MJE API pronta'));