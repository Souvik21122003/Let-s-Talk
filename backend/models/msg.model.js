import mongoose from 'mongoose';

const MsgSchema = new mongoose.Schema(
  {
    from:   { type: String, required: true },
    to:     { type: String, required: false },
    groupId: { type: String, default: null }, 
    content:{ type: String, required: true, trim: true },
  },
  { timestamps: true }
);
const Message =  mongoose.model('Message', MsgSchema);

 export { Message };
