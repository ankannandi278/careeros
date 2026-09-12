import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IJobMatch extends Document {
  user: Types.ObjectId;
  jobDescription: Types.ObjectId;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  partiallyMatchedSkills: string[];
  summary: string;
  createdAt: Date;
  updatedAt: Date;
}

const JobMatchSchema = new Schema<IJobMatch>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobDescription: { type: Schema.Types.ObjectId, ref: "JobDescription", required: true },
    matchScore: { type: Number, required: true },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    partiallyMatchedSkills: { type: [String], default: [] },
    summary: { type: String, default: "" },
  },
  { timestamps: true }
);

const JobMatch: Model<IJobMatch> =
  (models.JobMatch as Model<IJobMatch>) ||
  model<IJobMatch>("JobMatch", JobMatchSchema);

export default JobMatch;
