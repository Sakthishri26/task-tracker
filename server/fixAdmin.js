require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const hash = await bcrypt.hash('Password123!', 10);

  const result = await mongoose.connection.db.collection('users').updateOne(
    { email: 'admin@demo.com' },
    {
      $set: {
        password: hash,
        isActive: true,
        role: 'ADMIN',
      },
    }
  );

  console.log('Matched:', result.matchedCount, 'Modified:', result.modifiedCount);

  // Immediately verify bcrypt.compare works against what is stored in DB:
  const user = await mongoose.connection.db.collection('users').findOne({ email: 'admin@demo.com' });
  const ok = await bcrypt.compare('Password123!', user.password);
  console.log('Login check for admin@demo.com / Password123! ->', ok);

  process.exit(0);
}

run();
