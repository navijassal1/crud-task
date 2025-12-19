const { dataBaseBackupJob } = require("./database-backup-job");

const startJobs = () => {
  dataBaseBackupJob.start();
};
console.log('Cron Jobs Scheduled!')
module.exports = startJobs;
