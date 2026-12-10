const prisma = require('./prisma');

const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log('[PostgreSQL + Prisma] Connected successfully to database');
  } catch (error) {
    console.error(`[PostgreSQL + Prisma] Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
