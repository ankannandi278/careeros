import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IGitHubAnalysis extends Document {
  user: Types.ObjectId;
  username: string;
  repoCount: number;
  languages: Record<string, number>;
  totalStars: number;
  totalForks: number;
  reposWithReadme: number;
  recentActivityCount: number;
  strengthScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendedImprovements: string[];
  recommendedProjects: string[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
}

const GitHubAnalysisSchema = new Schema<IGitHubAnalysis>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    username: { type: String, required: true },
    repoCount: { type: Number, default: 0 },
    languages: { type: Schema.Types.Mixed, default: {} },
    totalStars: { type: Number, default: 0 },
    totalForks: { type: Number, default: 0 },
    reposWithReadme: { type: Number, default: 0 },
    recentActivityCount: { type: Number, default: 0 },
    strengthScore: { type: Number, required: true },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    recommendedImprovements: { type: [String], default: [] },
    recommendedProjects: { type: [String], default: [] },
    summary: { type: String, default: "" },
  },
  { timestamps: true }
);

const GitHubAnalysis: Model<IGitHubAnalysis> =
  (models.GitHubAnalysis as Model<IGitHubAnalysis>) ||
  model<IGitHubAnalysis>("GitHubAnalysis", GitHubAnalysisSchema);

export default GitHubAnalysis;
