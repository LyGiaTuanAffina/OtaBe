import dotenv from 'dotenv';
dotenv.config();

import { exec } from 'child_process';

const generateEntities = (host, port, name, user, pass, type) => {
  exec(
    `npx typeorm-model-generator -h ${host} -p ${port} -d ${name} -u ${user} -x ${pass} -e ${type} -o ./src --strictMode !`,
  );
};

generateEntities(
  process.env.DB_HOST,
  process.env.DB_PORT,
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  process.env.DB_TYPE,
);
