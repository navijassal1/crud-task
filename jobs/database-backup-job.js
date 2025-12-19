const cron = require("node-cron");
const mysqldump = require("mysqldump");
const fs = require("fs");

const dataBaseBackupJob = cron.schedule("0 */1 * * *", async () => {
  await dbBackup();
  console.log("Database Backup Job Runs");
});

const dbBackup = async () => {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    const date = today.getDate();
    const dateNow = `${year}-${month}-${date}`; //eg 2025-12-06

    const uploadDir = `${process.cwd()}/public/db-backups/db-${dateNow}`;

    const hours = today.getHours();

    fs.mkdirSync(uploadDir, { recursive: true });

    const count = fs.readdirSync(uploadDir).length;

    await mysqldump({
      connection: {
        host: "localhost",
        user: "root",
        password: "",
        database: "crud_task",
      },
      dumpToFile: `${uploadDir}/dump-${hours}-${count + 1}.sql`,
    });
    console.log("6");
  } catch (error) {
    console.log("oooooo");
    console.error(error.message);
  }
};

module.exports = { dataBaseBackupJob };
