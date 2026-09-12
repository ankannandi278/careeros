import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IProfile extends Document {
  user: Types.ObjectId;
  education: string;
  targetJobRole: string;
  experienceLevel: "student" | "entry" | "mid" | "senior";
  skills: string[];
  preferredIndustry: string;
  preferredLocation: string;
  githubUsername: string;
  linkedinUrl: string;
  portfolioUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProfileSchema = new Schema<IProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    education: {
      type: String,
      default: "",
    },
    targetJobRole: {
      type: String,
      default: "",
    },
    experienceLevel: {
      type: String,
      enum: ["student", "entry", "mid", "senior"],
      default: "student",
    },
    skills: {
      type: [String],
      default: [],
    },
    preferredIndustry: {
      type: String,
      default: "",
    },
    preferredLocation: {
      type: String,
      default: "",
    },
    githubUsername: {
      type: String,
      default: "",
    },
    linkedinUrl: {
      type: String,
      default: "",
    },
    portfolioUrl: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Profile: Model<IProfile> =
  (models.Profile as Model<IProfile>) ||
  model<IProfile>("Profile", ProfileSchema);

export default Profile;