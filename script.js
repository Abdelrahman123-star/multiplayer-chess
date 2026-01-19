const prisma = require("./src/config/prisma");


async function main() {
    const user = await prisma.user.findMany({});
    // const user = await prisma.user.create({
    //     data: {
    //         username: "testuser123",
    //         email: "test1@test.com23",
    //         password: "hashedpassword",
    //         role: "ADMIN"
    //     }
    // });

    console.log(user);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
