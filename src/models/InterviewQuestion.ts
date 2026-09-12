import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IInterviewQuestion extends Document {
  interview: Types.ObjectId;
  user: Types.ObjectId;
  order: number;
  question: string;
  category: string;
  answer: string | null;
  evaluation: {
    score: number;
    technicalCorrectness: number;
    communication: number;
    relevance: number;
    confidence: number;
    structure: number;
    whatWasGood: string[];
    whatWasWeak: string[];
    betterAnswerStructure: string;
    suggestedImprovedAnswer: string;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewQuestionSchema = new Schema<IInterviewQuestion>(
  {
    interview: { type: Schema.Types.ObjectId, ref: "Interview", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: Number, required: true },
    question: { type: String, required: true },
    category: { type: String, default: "" },
    answer: { type: String, default: null },
    evaluation: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const InterviewQuestion: Model<IInterviewQuestion> =
  (models.InterviewQuestion as Model<IInterviewQuestion>) ||
  model<IInterviewQuestion>("InterviewQuestion", InterviewQuestionSchema);

export default InterviewQuestion;
