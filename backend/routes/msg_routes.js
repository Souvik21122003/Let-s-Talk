import express from 'express';
import { getAllDirectMessgaes } from '../controllers/msg.controller.js';


const MsgRouter = express.Router();

MsgRouter.get('/alldm/:to/:from', getAllDirectMessgaes);

export {MsgRouter};