import {userModel} from "../models/user.model.js";
import jwt from 'jsonwebtoken';
import bcrypt from "bcryptjs";

function generateAccessToken(user) {
    return jwt.sign(user, "sab dost dhokebazz hain", { expiresIn: "30m" });
  }

  function generateRefreshToken(user) {
    const refreshToken = jwt.sign(user, "aslam sabse bada randi hai ", { expiresIn: "7d" });
    // refreshTokensStore.push(refreshToken);
    return refreshToken;
}

const saltRounds = 10; // higher = more secure but slower

async function hashPassword(password) {
  const hash = await bcrypt.hash(password, saltRounds);
  console.log("Hashed:", hash);
  return hash;
}


const getAllUsers=async (req, res) => {
    try {
        const loggedInUserId = req.params.id; // Assuming user ID is stored in req.user

        
        const users = await userModel.find({ _id: { $ne: loggedInUserId } }).select('-password -refreshToken');
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });           
    }
}


const SignupUser=async(req,res)=>{
    try {
        console.log(req.body);
        const { fullName, username, password, confirmPassword, gender } = req.body;

        const foundUser=await userModel.findOne({ username: username });
        console.log("1");

        if(foundUser){
            return res.status(400).json({ error: 'Username already exists' });
        }

        if(password !== confirmPassword){
            return res.status(400).json({ error: 'Passwords do not match' });
        }


        const hashedPassword = await hashPassword(password);
        const accesToken = generateAccessToken({ username ,password: hashedPassword });
        const refreshToken = generateRefreshToken({ username,password: hashedPassword });
        
        const newUser = new userModel({
            fullName: fullName,
            username: username,
            password: hashedPassword,
            refreshToken: refreshToken,
        });
        
        await newUser.save();
        
        const safeUser = await userModel.findById(newUser._id).select('-password');
        
        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: false, // set to true in production (HTTPS)
            sameSite: "strict"
        });

        return res.status(201).json({ message: 'User registered successfully', user: newUser,accesToken: accesToken });
    }
        catch (error) {
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }
    
    const LoginUser =async (req,res)=>{

        try {
            console.log(req.body);
            const { username, password } = req.body;
            const existingUser=await userModel.findOne({ username: username });
            const enc_password=existingUser.password;
            if(!existingUser){
                return res.status(400).json({ error: 'User not found' });
            }
            const isPasswordValid = await bcrypt.compare(password, enc_password);
            if (!isPasswordValid) {
                return res.status(400).json({ error: 'Invalid password' });
            }
            const accesToken = generateAccessToken({ username, password: enc_password });
            const refreshToken = generateRefreshToken({ username, password: enc_password });    
            existingUser.refreshToken = refreshToken;
            await existingUser.save();
            res.cookie("refreshToken", refreshToken, {
                httpOnly: true,
                secure: false, // set to true in production (HTTPS)
                sameSite: "strict"
            });
            return res.status(200).json({ message: 'Login successful', user: existingUser, accesToken: accesToken });
        } catch (error) {
            
        }
    }

    const LogoutUser = async (req, res) => {
        try {
            const { userId } = req.body;
            if (!userId) {
                return res.status(400).json({ error: 'User ID is required' });
            }
            const user = await userModel.findById(userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            user.refreshToken = null;
            await user.save();
            res.clearCookie("refreshToken");
            return res.status(200).json({ message: 'Logout successful' });
        } catch (error) {   
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    }

    const uploadProfilePicture = async (req, res) => {
        try {
            const { userId ,file} = req.body;
            // Assuming you're using multer for file uploads

            if (!file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const user = await userModel.findById(userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            user.profilePicture = file; // Save the file path in the user's profile
            await user.save();

            return res.status(200).json({ message: 'Profile picture uploaded successfully' });
        } catch (error) {
            console.error('Error uploading profile picture:', error);
            return res.status(500).json({ error: 'Internal Server Error' });
        }
    };


    export { SignupUser ,LoginUser,LogoutUser,getAllUsers,uploadProfilePicture };