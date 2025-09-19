import mongoose from "mongoose";
// import 'dotenv/config'

const connectToMongoDB = async () => {
console.log(process.env.PORT);

	try {
		await mongoose.connect(process.env.MONGO_URI );
		console.log("Connected to MongoDB");
	} catch (error) {
		console.log("Error connecting to MongoDB", error.message);
	}
};

export default connectToMongoDB;