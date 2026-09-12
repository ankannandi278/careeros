import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface IResume extends Document {
  user: Types.ObjectId;
  fileName: string;
  fileType: "pdf" | "docx";
  extractedText: string;
  createdAt: Date;
  updatedAt: Date;
}

const ResumeSchema = new Schema<IResume>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, enum: ["pdf", "docx"], required: true },
    extractedText: { type: String, required: true },
  },
  { timestamps: true }
);

const Resume: Model<IResume> =
  (models.Resume as Model<IResume>) ||
  model<IResume>("Resume", ResumeSchema);

export default Resume;
