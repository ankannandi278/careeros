import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IWeakness {
  category: string;
  problem: string;
  whyItMatters: string;
  suggestedImprovement: string;
  exampleImprovement: string;
}

export interface IResumeAnalysis extends Document {
  user: Types.ObjectId;
  resume: Types.ObjectId;
  overallScore: number;
  atsScore: number;
  technicalSkillsScore: number;
  projectScore: number;
  experienceScore: number;
  educationScore: number;
  keywordScore: number;
  extractedSkills: string[];
  weaknesses: IWeakness[];
  missingKeywords: string[];
  formattingIssues: string[];
  improvedVersion?: {
    improvedSections: Array<{
      sectionTitle: string;
      original: string;
      improved: string;
      changesExplained: string;
    }>;
    disclaimer: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const WeaknessSchema = new Schema<IWeakness>(
  {
    category: String,
    problem: String,
    whyItMatters: String,
    suggestedImprovement: String,
    exampleImprovement: String,
  },
  { _id: false }
);

const ResumeAnalysisSchema = new Schema<IResumeAnalysis>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    resume: { type: Schema.Types.ObjectId, ref: "Resume", required: true },
    overallScore: { type: Number, required: true },
    atsScore: { type: Number, required: true },
    technicalSkillsScore: { type: Number, required: true },
    projectScore: { type: Number, required: true },
    experienceScore: { type: Number, required: true },
    educationScore: { type: Number, required: true },
    keywordScore: { type: Number, required: true },
    extractedSkills: { type: [String], default: [] },
    weaknesses: { type: [WeaknessSchema], default: [] },
    missingKeywords: { type: [String], default: [] },
    formattingIssues: { type: [String], default: [] },
    improvedVersion: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const ResumeAnalysis: Model<IResumeAnalysis> =
  (models.ResumeAnalysis as Model<IResumeAnalysis>) ||
  model<IResumeAnalysis>("ResumeAnalysis", ResumeAnalysisSchema);

export default ResumeAnalysis;
