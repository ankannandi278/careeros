import { Schema, model, models, Document, Types, Model } from "mongoose";
export interface ISkillGapItem {
  skill: string;
  status: "strong" | "intermediate" | "missing";
  importance: "critical" | "high" | "medium" | "low";
  recommendedLearningOrder: number;
  estimatedDifficulty: "beginner" | "intermediate" | "advanced";
  recommendedProject: string;
  interviewImportance: "critical" | "high" | "medium" | "low";
}

export interface ISkill extends Document {
  user: Types.ObjectId;
  targetRole: string;
  items: ISkillGapItem[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
}

const SkillGapItemSchema = new Schema<ISkillGapItem>(
  {
    skill: String,
    status: { type: String, enum: ["strong", "intermediate", "missing"] },
    importance: { type: String, enum: ["critical", "high", "medium", "low"] },
    recommendedLearningOrder: Number,
    estimatedDifficulty: { type: String, enum: ["beginner", "intermediate", "advanced"] },
    recommendedProject: String,
    interviewImportance: { type: String, enum: ["critical", "high", "medium", "low"] },
  },
  { _id: false }
);

const SkillSchema = new Schema<ISkill>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetRole: { type: String, required: true },
    items: { type: [SkillGapItemSchema], default: [] },
    summary: { type: String, default: "" },
  },
  { timestamps: true }
);

const Skill: Model<ISkill> =
  (models.Skill as Model<ISkill>) ||
  model<ISkill>("Skill", SkillSchema);

export default Skill;
