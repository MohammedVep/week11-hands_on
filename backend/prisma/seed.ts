import { PrismaClient, Role } from "../prisma/generated/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

const userData = [
  {
    email: 'andrei@example.com',
    username: 'andreit',
    firstName: 'Andrei',
    lastName: 'Torres',
    role: Role.ADMIN,
    reviews: {
      create: [
        { reviewText: 'Great product! Highly recommend it to everyone.', published: true },
        { reviewText: 'Fast shipping and excellent quality.', published: true },
        { reviewText: 'Draft review - needs more detail before publishing.', published: false },
      ],
    },
  },
  {
    email: 'bob@example.com',
    username: 'bob',
    firstName: 'Bob',
    lastName: 'Smith',
    phoneNumber: '555-0102',
    reviews: {
      create: [
        { reviewText: 'Exceeded my expectations. Will buy again!', published: true },
        { reviewText: 'Good value for money.', published: true },
        { reviewText: 'Working on a detailed comparison review.', published: false },
      ],
    },
  },
  {
    email: 'alice@example.com',
    username: 'alicej',
    firstName: 'Alice',
    lastName: 'Johnson',
    phoneNumber: '555-0103',
    reviews: {
      create: [
        { reviewText: 'Absolutely love this! Five stars without hesitation.', published: true },
        { reviewText: 'The quality is top-notch. Very satisfied with my purchase.', published: true },
        { reviewText: 'Still testing the product before writing a full review.', published: false },
      ],
    },
  },
  {
    email: 'carlos@example.com',
    username: 'carlosm',
    firstName: 'Carlos',
    lastName: 'Martinez',
    phoneNumber: '555-0104',
    reviews: {
      create: [
        { reviewText: 'Solid build quality. Does exactly what it promises.', published: true },
        { reviewText: 'Customer support was very helpful when I had questions.', published: true },
        { reviewText: 'Comparing this with a competitor product right now.', published: false },
      ],
    },
  },
  {
    email: 'diana@example.com',
    username: 'dianaw',
    firstName: 'Diana',
    lastName: 'Wilson',
    phoneNumber: '555-0105',
    reviews: {
      create: [
        { reviewText: 'Perfect for everyday use. Very intuitive design.', published: true },
        { reviewText: 'Arrived well-packaged and in perfect condition.', published: true },
        { reviewText: 'Need to use it a bit longer before finalizing my thoughts.', published: false },
      ],
    },
  },
  {
    email: 'ethan@example.com',
    username: 'ethanb',
    firstName: 'Ethan',
    lastName: 'Brown',
    phoneNumber: '555-0106',
    reviews: {
      create: [
        { reviewText: 'Best purchase I have made this year. Highly recommended!', published: true },
        { reviewText: 'Great price-to-quality ratio. Would buy again.', published: true },
        { reviewText: 'Draft: want to add more photos before publishing.', published: false },
      ],
    },
  },
  {
    email: 'fiona@example.com',
    username: 'fionad',
    firstName: 'Fiona',
    lastName: 'Davis',
    phoneNumber: '555-0107',
    reviews: {
      create: [
        { reviewText: 'Exactly as described. No surprises, just a great product.', published: true },
        { reviewText: 'I use this daily and it has held up very well.', published: true },
        { reviewText: 'Waiting to see long-term durability before full review.', published: false },
      ],
    },
  },
  {
    email: 'george@example.com',
    username: 'georgem',
    firstName: 'George',
    lastName: 'Miller',
    phoneNumber: '555-0108',
    reviews: {
      create: [
        { reviewText: 'Outstanding quality. Exceeded all my expectations.', published: true },
        { reviewText: 'Delivery was super fast. Already using and loving it.', published: true },
        { reviewText: 'Writing up a full technical breakdown soon.', published: false },
      ],
    },
  },
  {
    email: 'hannah@example.com',
    username: 'hannaht',
    firstName: 'Hannah',
    lastName: 'Taylor',
    phoneNumber: '555-0109',
    reviews: {
      create: [
        { reviewText: 'Very impressed with the overall experience. Will return.', published: true },
        { reviewText: 'Packaging was eco-friendly and the product is excellent.', published: true },
        { reviewText: 'Working on side-by-side comparison before posting.', published: false },
      ],
    },
  },
  {
    email: 'ivan@example.com',
    username: 'ivanc',
    firstName: 'Ivan',
    lastName: 'Clark',
    phoneNumber: '555-0110',
    reviews: {
      create: [
        { reviewText: 'Reliable and well-made. Exactly what I was looking for.', published: true },
        { reviewText: 'Great seller, smooth transaction, quality item.', published: true },
        { reviewText: 'Drafting a review with detailed pros and cons.', published: false },
      ],
    },
  },
];

export async function main() {
  console.log("Starting to seed...");

  const hashedPassword = await bcrypt.hash('12345', 10);

  for (const u of userData) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, password: hashedPassword },
    });
  }
  
  console.log("Seeding finished.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });