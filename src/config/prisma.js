const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient({
    // log: ["query", "error"], // Now Prisma will: Print SQL queries , Show DB errors clearly
});

module.exports = prisma;
