import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IChatMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

export interface IChatHistory extends Document {
  user: Types.ObjectId;
  messages: IChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ChatHistorySchema = new Schema<IChatHistory>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    messages: { type: [ChatMessageSchema], default: [] },
  },
  { timestamps: true }
);

const ChatHistory: Model<IChatHistory> =
  (models.ChatHistory as Model<IChatHistory>) ||
  model<IChatHistory>("ChatHistory", ChatHistorySchema);

export default ChatHistory;
