require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

async function fix() {
  await mongoose.connect(process.env.MONGO_URI);
  const hash = await bcrypt.hash('Password123!', 10);

  await mongoose.connection.db.collection('users').updateOne(
    { email: 'admin@demo.com' },
    { $set: { password: hash, isActive: true, role: 'ADMIN' } }
  );

  console.log('FIXED! You can log in now.');
  process.exit(0);
}

fix();
