import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pg from 'pg';
const {Pool}=pg;
const {DATABASE_URL,ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
if(!DATABASE_URL||!ADMIN_NAME||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12) {
 console.error('Defina DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 12 caracteres).');
 process.exit(1);
}
const pool=new Pool({connectionString:DATABASE_URL,ssl:process.env.PGSSLMODE==='disable'?false:{rejectUnauthorized:false}});
try {
 const hash=await bcrypt.hash(ADMIN_PASSWORD,12);
 await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING",[ADMIN_NAME,ADMIN_EMAIL,hash]);
 console.log('Administrador criado, ou já existente. Por segurança, não é apresentada a palavra-passe.');
} finally { await pool.end(); }