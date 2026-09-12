import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IRoadmapPhase {
  _id: Types.ObjectId;
  phaseNumber: number;
  title: string;
  description: string;
  skills: string[];
  status: "not_started" | "in_progress" | "completed";
  priority: "high" | "medium" | "low";
  projectRecommendation: string;
  estimatedTime: string;
  progress: number; // 0-100, user-updatable
}

export interface IRoadmap extends Document {
  user: Types.ObjectId;
  targetRole: string;
  phases: IRoadmapPhase[];
  createdAt: Date;
  updatedAt: Date;
}

const RoadmapPhaseSchema = new Schema<IRoadmapPhase>(
  {
    phaseNumber: Number,
    title: String,
    description: String,
    skills: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["not_started", "in_progress", "completed"],
      default: "not_started",
    },
    priority: { type: String, enum: ["high", "medium", "low"] },
    projectRecommendation: String,
    estimatedTime: String,
    progress: { type: Number, default: 0, min: 0, max: 100 },
  },
  { _id: true }
);

const RoadmapSchema = new Schema<IRoadmap>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetRole: { type: String, required: true },
    phases: { type: [RoadmapPhaseSchema], default: [] },
  },
  { timestamps: true }
);
const Roadmap: Model<IRoadmap> =
  (models.Roadmap as Model<IRoadmap>) ||
  model<IRoadmap>("Roadmap", RoadmapSchema);

export default Roadmap;
