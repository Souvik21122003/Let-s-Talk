import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    fullName:         { type: String, required: true, unique: true },  
    username:       { type: String, required: true, unique: true, trim: true },
    password:       { type: String, required: true },                
    profilePicture: { type: String, default: '' },
    refreshToken:   { type: String, default: '' },               
  },
  { timestamps: true }                                               
);

const userModel= await mongoose.model('userModel', UserSchema);

export {userModel}