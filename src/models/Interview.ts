import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IInterview extends Document {
  user: Types.ObjectId;
  role: string;
  type: "technical" | "behavioral" | "hr" | "mixed";
  difficulty: "easy" | "medium" | "hard";
  status: "in_progress" | "completed";
  overallScore: number | null;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, required: true },
    type: { type: String, enum: ["technical", "behavioral", "hr", "mixed"], required: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], required: true },
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
    overallScore: { type: Number, default: null },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const Interview: Model<IInterview> =
  (models.Interview as Model<IInterview>) ||
  model<IInterview>("Interview", InterviewSchema);

export default Interview;
