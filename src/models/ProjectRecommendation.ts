import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IProjectRecommendation extends Document {
  user: Types.ObjectId;
  title: string;
  problemStatement: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  requiredTechnologies: string[];
  features: string[];
  skillsDemonstrated: string[];
  resumeImpact: string;
  suggestedGithubStructure: string[];
  addedToRoadmap: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectRecommendationSchema = new Schema<IProjectRecommendation>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    problemStatement: { type: String, required: true },
    difficulty: { type: String, enum: ["beginner", "intermediate", "advanced"], required: true },
    requiredTechnologies: { type: [String], default: [] },
    features: { type: [String], default: [] },
    skillsDemonstrated: { type: [String], default: [] },
    resumeImpact: { type: String, default: "" },
    suggestedGithubStructure: { type: [String], default: [] },
    addedToRoadmap: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const ProjectRecommendation: Model<IProjectRecommendation> =
  (models.ProjectRecommendation as Model<IProjectRecommendation>) ||
  model<IProjectRecommendation>(
    "ProjectRecommendation",
    ProjectRecommendationSchema
  );

export default ProjectRecommendation;
