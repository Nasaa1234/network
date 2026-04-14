export type UserRole = "user" | "admin";

export type ParticipantType = "student" | "engineer";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface UserProfile {
  email: string;
  role: UserRole;
  createdAt?: unknown;
}

export interface PdfFileMeta {
  name: string;
  url: string;
  fullPath: string;
}

export interface Submission {
  userId: string;
  lastname: string;
  firstname: string;
  type: ParticipantType;
  school?: string;
  major?: string;
  workplace?: string;
  phone: string;
  email: string;
  pdfFiles: PdfFileMeta[];
  status: SubmissionStatus;
  submittedAt?: unknown;
  updatedAt?: unknown;
}
