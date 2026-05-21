const mongoose = require('mongoose');
const dotenv = require('dotenv');
const products = require('./data/products');
const Product = require('./models/Product');
const User = require('./models/User');

dotenv.config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const importData = async () => {
  try {
    await connectDB();

    // clear existing data
    await Product.deleteMany();
    await User.deleteMany();

    // create an admin user
    const adminUser = new User({
      name: 'Admin',
      email: 'admin@example.com',
      password: '123456',
      isAdmin: true,
    });
    await adminUser.save();

    const createdProducts = await Product.insertMany(products);
    console.log('Data Imported! Admin user created with email admin@example.com and password 123456');
    process.exit();
  } catch (error) {
    console.error(`${error}`);
    process.exit(1);
  }
};

if (process.argv[2] === '-d') {
  const destroyData = async () => {
    try {
      await connectDB();
      await Product.deleteMany();
      console.log('Data Destroyed!');
      process.exit();
    } catch (error) {
      console.error(`${error}`);
      process.exit(1);
    }
  };
  destroyData();
} else {
  importData();
}
