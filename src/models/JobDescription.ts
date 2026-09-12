import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IJobDescription extends Document {
  user: Types.ObjectId;
  rawText: string;
  jobTitle: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceRequirements: string;
  tools: string[];
  responsibilities: string[];
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
}

const JobDescriptionSchema = new Schema<IJobDescription>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rawText: { type: String, required: true },
    jobTitle: { type: String, default: "" },
    requiredSkills: { type: [String], default: [] },
    preferredSkills: { type: [String], default: [] },
    experienceRequirements: { type: String, default: "" },
    tools: { type: [String], default: [] },
    responsibilities: { type: [String], default: [] },
    keywords: { type: [String], default: [] },
  },
  { timestamps: true }
);

const JobDescription: Model<IJobDescription> =
  (models.JobDescription as Model<IJobDescription>) ||
  model<IJobDescription>("JobDescription", JobDescriptionSchema);

export default JobDescription;
