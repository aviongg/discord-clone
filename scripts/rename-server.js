const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://postgres@localhost:5434/discord_clone?schema=public'
});

async function main() {
  const res1 = await pool.query(`UPDATE servers SET name = 'TUF Study Hub' WHERE name = 'NUST Study Hub'`);
  console.log(`Updated ${res1.rowCount} server(s) to 'TUF Study Hub'`);

  const res2 = await pool.query(`UPDATE channels SET topic = REPLACE(topic, 'NUST Study Hub', 'TUF Study Hub') WHERE topic LIKE '%NUST Study Hub%'`);
  console.log(`Updated ${res2.rowCount} channel topic(s)`);

  const res3 = await pool.query(`SELECT id, name FROM servers WHERE name = 'TUF Study Hub'`);
  console.log('Confirmed active server in database:', res3.rows);

  await pool.end();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
