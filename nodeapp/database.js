let mysql = require('mysql2');

function dbConfig() {
  if (process.env.DB_HOST) {
    return {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    };
  }

  let get_secret = require('./secrets_DB.json');
  return {
    host: get_secret.db.host,
    port: get_secret.db.port,
    user: get_secret.db.user,
    password: get_secret.db.password,
    database: get_secret.db.database
  };
}

let mineral = mysql.createPool(dbConfig());

module.exports = {mineral};
