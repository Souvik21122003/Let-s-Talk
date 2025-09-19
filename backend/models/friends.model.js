import mongoose from "mongoose";

const friendSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId, // reference to the user
    ref: "User",
    required: true
  },
  friends: [
    {
      type: mongoose.Schema.Types.ObjectId, // each friend's userId
      ref: "User"
    }
  ]
}, { timestamps: true });

const Friend= mongoose.model("Friend", friendSchema);
export { Friend };
