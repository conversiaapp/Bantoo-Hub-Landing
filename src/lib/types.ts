export type Role = "superadmin" | "admin" | "staff" | "customer";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  role: Role;
  role_label: string;
  is_active: boolean;
  is_superadmin: boolean;
  /** Owner/admin/staff of at least one business (can open the dashboard). */
  manages_business: boolean;
  bantoo_linked: boolean;
  last_login_at: string | null;
  created_at: string | null;
}

/** What POST /auth/login, /auth/register, /auth/refresh and /auth/sso/exchange return. */
export interface IssuedSession {
  token: string;
  token_type: "Bearer";
  expires_at: string;
  remember: boolean;
  user: User;
}

export interface DeviceSession {
  id: number;
  device: string;
  ip_address: string | null;
  remember: boolean;
  last_used_at: string | null;
  created_at: string | null;
  expires_at: string | null;
  current: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; per_page: number; total: number; from: number | null; to: number | null };
  // Raw Laravel paginator (non-resource endpoints) puts these at the top level.
  current_page?: number;
  last_page?: number;
  total?: number;
  from?: number | null;
  to?: number | null;
}

export interface TicketType {
  id: number;
  event_id: number;
  name: string;
  description: string | null;
  price: number;
  quota: number | null;
  sold: number;
  remaining: number | null;
  sale_starts_at: string | null;
  sale_ends_at: string | null;
  max_per_order: number;
  is_active: boolean;
  sort: number;
  unavailable_reason: string | null;
}

export interface EventItem {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  slug: string;
  title: string;
  category: string | null;
  summary: string | null;
  description: string | null;
  speaker: string | null;
  venue_name: string | null;
  venue_address: string | null;
  city: string | null;
  is_online: boolean;
  online_url?: string | null;
  starts_at: string;
  ends_at: string | null;
  banner_url: string | null;
  status: "draft" | "published" | "cancelled" | "completed";
  is_featured: boolean;
  max_tickets_per_order: number;
  terms: string | null;
  is_on_sale: boolean;
  price_from?: number | null;
  ticket_types: TicketType[];
  stats?: { tickets_sold: number; revenue: number; checked_in: number };
  created_at: string | null;
}

export interface EventSummary {
  id: number;
  slug: string;
  title: string;
  starts_at: string;
  venue_name: string | null;
  city: string | null;
  is_online: boolean;
  banner_url: string | null;
}

export interface Payment {
  id: number;
  code: string;
  amount: number;
  payer_name: string;
  payer_account: string | null;
  status: "pending" | "accepted" | "rejected";
  notes: string | null;
  rejection_reason: string | null;
  has_proof: boolean;
  method?: { id: number; name: string; type: string } | null;
  payable: {
    type: "order" | "competition_registration" | "membership" | "education_enrollment" | "education_invoice";
    id: number;
    reference: string;
    label: string;
    email: string;
    amount_due: number;
  } | null;
  verified_by?: string | null;
  verified_at: string | null;
  refunds?: { id: number; amount: number; reason: string; status: string; processed_at: string | null }[];
  created_at: string | null;
}

export interface Ticket {
  id: number;
  code: string;
  status: "valid" | "void";
  attendee_name: string;
  attendee_email: string | null;
  ticket_type?: string;
  event?: EventSummary;
  order_code?: string;
  checked_in_at: string | null;
  checked_in_by?: string | null;
}

export interface Order {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  code: string;
  status: "pending" | "awaiting_verification" | "paid" | "cancelled" | "expired" | "refunded";
  event?: EventSummary;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  subtotal: number;
  discount: number;
  total: number;
  voucher_code?: string | null;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string | null;
  can_pay: boolean;
  can_cancel: boolean;
  ticket_count?: number;
  items?: { id: number; ticket_type_id: number; name: string; unit_price: number; quantity: number; line_total: number }[];
  tickets?: Ticket[];
  payments?: Payment[];
}

export interface PaymentMethod {
  id: number;
  name: string;
  type: "bank_transfer" | "ewallet" | "qris";
  account_name: string | null;
  account_number: string | null;
  instructions: string | null;
  is_active?: boolean;
  sort?: number;
}

export interface Competition {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  event?: { id: number; title: string; slug: string } | null;
  event_id: number | null;
  slug: string;
  name: string;
  category: string | null;
  summary: string | null;
  description: string | null;
  rules: string | null;
  logo_url: string | null;
  team_size_min: number;
  team_size_max: number;
  early_price: number | null;
  early_quota: number | null;
  early_until: string | null;
  normal_price: number;
  current_price: number;
  current_tier: "early" | "normal";
  quota: number | null;
  registered: number;
  remaining: number | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  closed_reason: string | null;
  guidebook_url: string | null;
  group_link?: string | null;
  current_round: string | null;
  submission_open: boolean;
  is_active: boolean;
  schedules?: { id: number; title: string; description: string | null; starts_at: string; ends_at: string | null; location: string | null }[];
}

export interface Registration {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  code: string;
  competition: { id: number; slug: string; name: string; current_round: string | null; submission_open: boolean; group_link: string | null } | null;
  team_name: string | null;
  institution: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  price_tier: "early" | "normal";
  amount: number;
  status: "pending" | "awaiting_verification" | "confirmed" | "cancelled" | "expired" | "refunded";
  stage: string | null;
  rank: string | null;
  admin_notes?: string | null;
  can_pay: boolean;
  can_submit: boolean;
  expires_at: string | null;
  confirmed_at: string | null;
  created_at: string | null;
  members_count?: number;
  members?: { id: number; name: string; email: string | null; phone: string | null; student_id: string | null; is_leader: boolean }[];
  submissions?: { id: number; round: string; title: string; link_url: string | null; has_file: boolean; notes: string | null; score: number | string | null; feedback: string | null; created_at: string | null }[];
  payments?: Payment[];
}

export interface MembershipPlan {
  id: number;
  name: string;
  description: string | null;
  price: number;
  duration_days: number;
  benefits: string[] | null;
  is_active: boolean;
  sort: number;
}

export interface Membership {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  membership_number: string;
  plan?: { id: number; name: string; duration_days: number; benefits: string[] };
  name: string;
  email: string;
  phone: string | null;
  institution: string | null;
  amount: number;
  status: "pending" | "awaiting_verification" | "active" | "expired" | "cancelled" | "refunded";
  can_pay: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string | null;
  payments?: Payment[];
}

export interface Faq {
  id: number;
  category: string;
  question: string;
  answer: string;
  keywords?: string | null;
  sort?: number;
  is_active?: boolean;
}

export type Settings = Record<string, string | null>;

// ── Education (courses, classes, quizzes) ──────────────────────────────────

export type CourseLevel = "beginner" | "intermediate" | "advanced" | "all_levels";

export interface ClassSession {
  id: number;
  class_id: number;
  title: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  meeting_url?: string | null;
  attendance?: { status: string }[];
  class_group?: ClassGroup & { course?: Course };
}

export interface ClassGroup {
  id: number;
  name: string;
  instructor_name: string | null;
  capacity: number | null;
  status?: string;
  enrollment_closes_at?: string | null;
  active_enrollments_count?: number;
  sessions?: ClassSession[];
}

export interface Lesson {
  id: number;
  title: string;
  description: string | null;
  content?: string | null;
  video_url?: string | null;
  resource_title?: string | null;
  resource_url?: string | null;
  duration_minutes: number;
  position: number;
  is_preview: boolean;
  progress?: { progress_seconds: number; completed_at: string | null }[];
}

export interface QuizSummary {
  reveal_answers_after_submit?: boolean;
  id: number;
  title: string;
  instructions: string | null;
  pass_score: number;
  time_limit_minutes: number | null;
  question_count: number | null;
  max_attempts: number | null;
  feedback_mode: "immediate" | "end" | "none";
  /** The user teaches this course: practice attempts, drafts included. */
  practice?: boolean;
  status?: string;
  questions_count?: number;
  attempts?: { id: number; attempt_number: number; status: string; score_percent: number | null; passed: boolean | null }[];
}

export interface Course {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  description: string | null;
  skills: string[] | null;
  level: CourseLevel;
  instructor_name: string | null;
  thumbnail_url: string | null;
  price: number;
  visibility?: "public" | "invite";
  is_featured: boolean;
  lessons_count?: number;
  enrollments_count?: number;
  lessons?: Lesson[];
  classes?: ClassGroup[];
  quizzes?: QuizSummary[];
}

export type EnrollmentStatus = "pending" | "awaiting_verification" | "active" | "completed" | "cancelled" | "refunded";

export interface Enrollment {
  business_id?: number | null;
  business?: BusinessBrief | null;
  id: number;
  enrollment_number: string;
  status: EnrollmentStatus;
  amount: number;
  enrolled_at: string;
  completed_at: string | null;
  course: Course;
  class_group: ClassGroup | null;
  course_progress?: { completed_lessons: number; total_lessons: number };
  payments?: Payment[];
}

export interface QuestionAsset {
  url: string;
  caption: string | null;
}

export interface AttemptQuestion {
  attempt_question_id: number;
  type: "single" | "multiple" | "matching" | "short" | "flashcard" | "boolean" | "ordering";
  topic: string | null;
  prompt: string;
  context: string | null;
  asset_url: string | null;
  asset_caption: string | null;
  assets?: QuestionAsset[];
  points: number;
  presentation: { options?: { id: string; text: string }[]; left?: { id: string; text: string }[]; right?: { id: string; text: string }[] };
  answer: QuizAnswer | null;
  is_correct: boolean | null;
  correct_answer: string[] | Record<string, string> | null;
  explanation: string | null;
  awarded_points: number | null;
}

/** single/multiple: { selected: [optionToken] } · matching: { [leftToken]: rightToken } */
export type QuizAnswer = { text?: string; selected?: string[] } & Record<string, unknown>;

export interface QuizAttempt {
  id: number;
  quiz_id: number;
  attempt_number: number;
  is_practice?: boolean;
  status: "in_progress" | "submitted" | "timed_out";
  started_at: string;
  submitted_at: string | null;
  expires_at: string | null;
  score_points: number | null;
  max_points: number | null;
  score_percent: number | null;
  passed: boolean | null;
  settings: { pass_score: number; time_limit_minutes: number | null; feedback_mode: "immediate" | "end" | "none"; allow_back_navigation: boolean; require_all_answers: boolean; reveal_answers_after_submit: boolean; topics: string[] };
  questions: AttemptQuestion[];
}

// ── Businesses (penyelenggara) ─────────────────────────────────────────────
export type BusinessType = "event" | "competition" | "education";

export interface BusinessBrief {
  id: number;
  name: string;
  slug: string;
  type: BusinessType;
  logo_url: string | null;
}

export interface Business extends BusinessBrief {
  type_label: string;
  tagline: string | null;
  description: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  status: string;
}

/** GET /me/businesses item. */
export interface BusinessMembership {
  business: Business;
  role: "owner" | "admin" | "staff" | "member";
  role_label: string;
  joined_at: string | null;
  via_platform: boolean;
}