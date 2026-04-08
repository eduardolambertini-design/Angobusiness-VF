const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function runMigration() {
  try {
    const sqlPath = path.join(__dirname, '..', 'database', '005_modulos_activaveis.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Divide por ponto e vírgula, mas ignora dentro de strings ou funções (simplificado)
    // Para este script específico, como não há funções complexas com ponto e vírgula, funciona.
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    console.log(`Encontradas ${statements.length} instruções SQL.`);

    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      console.log(`A executar (${i + 1}/${statements.length}): ${stmt.substring(0, 50).replace(/\n/g, ' ')}...`);
      await pool.query(stmt);
    }
    
    console.log('Migração concluída com sucesso!');
  } catch (err) {
    console.error('Erro na migração:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
