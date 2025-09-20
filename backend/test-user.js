const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');

// Connect to database
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function createTestUsers() {
  try {
    // Create test user 1
    const hashedPassword1 = await bcrypt.hash('password123', 10);
    const user1 = new User({
      name: 'Test User 1',
      email: 'test1@example.com',
      password: hashedPassword1,
      status: 'online'
    });
    await user1.save();
    console.log('Created test user 1:', user1.email);

    // Create test user 2
    const hashedPassword2 = await bcrypt.hash('password123', 10);
    const user2 = new User({
      name: 'Test User 2',
      email: 'test2@example.com',
      password: hashedPassword2,
      status: 'online'
    });
    await user2.save();
    console.log('Created test user 2:', user2.email);

    console.log('Test users created successfully!');
    console.log('Login credentials:');
    console.log('User 1: test1@example.com / password123');
    console.log('User 2: test2@example.com / password123');
  } catch (error) {
    if (error.code === 11000) {
      console.log('Test users already exist!');
      console.log('Login credentials:');
      console.log('User 1: test1@example.com / password123');
      console.log('User 2: test2@example.com / password123');
    } else {
      console.error('Error creating test users:', error);
    }
  } finally {
    mongoose.connection.close();
  }
}

createTestUsers();