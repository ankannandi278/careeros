import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface ICareerScore extends Document {
  user: Types.ObjectId;
  overallScore: number;
  breakdown: {
    skills: number;
    projects: number;
    resume: number;
    github: number;
    interview: number;
    jobMatch: number;
  };
  strongestArea: string;
  weakestArea: string;
  biggestOpportunity: string;
  recommendedNextAction: string;
  createdAt: Date;
  updatedAt: Date;
}

const CareerScoreSchema = new Schema<ICareerScore>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    overallScore: {
      type: Number,
      required: true,
    },
    breakdown: {
      skills: { type: Number, default: 0 },
      projects: { type: Number, default: 0 },
      resume: { type: Number, default: 0 },
      github: { type: Number, default: 0 },
      interview: { type: Number, default: 0 },
      jobMatch: { type: Number, default: 0 },
    },
    strongestArea: {
      type: String,
      default: "",
    },
    weakestArea: {
      type: String,
      default: "",
    },
    biggestOpportunity: {
      type: String,
      default: "",
    },
    recommendedNextAction: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

// Historical scores are kept (not upserted)
// so the dashboard can chart progress over time.

const CareerScore: Model<ICareerScore> =
  (models.CareerScore as Model<ICareerScore>) ||
  model<ICareerScore>("CareerScore", CareerScoreSchema);

export default CareerScore;