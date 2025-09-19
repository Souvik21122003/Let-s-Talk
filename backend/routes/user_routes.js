import express from 'express';
import { getAllUsers, LoginUser, LogoutUser, SignupUser, uploadProfilePicture } from '../controllers/user.controller.js';

const userRouter = express.Router();

userRouter.get('/', (req, res) => {
    res.send('User routes are working');
});
userRouter.post('/signup', SignupUser);
userRouter.post('/login', LoginUser);
userRouter.post('/logout',LogoutUser); 
userRouter.get('/allusers/:id',getAllUsers);
userRouter.post('/uploadProfilePicture', uploadProfilePicture); // Assuming uploadProfilePicture is defined in user.controller.js
// Added LogoutUser route

export {userRouter};
