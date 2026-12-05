import { Router } from 'express';
import { db, parseJsonArray } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';

const router = Router();

router.get('/', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;

  const myApplications = db
    .prepare(
      `
      SELECT a.*, j.title AS job_title, j.work_mode, j.location, j.salary_min, j.salary_max, c.name AS company_name
      FROM job_applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE a.candidate_id = ?
      ORDER BY a.created_at DESC
    `
    )
    .all(userId) as Record<string, unknown>[];

  const myPostedJobs = db
    .prepare(
      `
      SELECT j.*, c.name AS company_name,
        (SELECT COUNT(*) FROM job_applications a WHERE a.job_id = j.id) AS applicants_count
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.recruiter_id = ?
      ORDER BY j.created_at DESC
    `
    )
    .all(userId) as Record<string, unknown>[];

  const incomingApplicants = db
    .prepare(
      `
      SELECT a.*, j.title AS job_title, u.name AS candidate_name, u.title AS candidate_title, u.email AS candidate_email, u.avatar_initials
      FROM job_applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN users u ON u.id = a.candidate_id
      WHERE j.recruiter_id = ?
      ORDER BY a.created_at DESC
    `
    )
    .all(userId) as Record<string, unknown>[];

  const myContracts = db
    .prepare(
      `
      SELECT ctr.*,
        c.name AS client_name, f.name AS freelancer_name
      FROM contracts ctr
      JOIN users c ON c.id = ctr.client_id
      JOIN users f ON f.id = ctr.freelancer_id
      WHERE ctr.client_id = ? OR ctr.freelancer_id = ?
      ORDER BY ctr.created_at DESC
    `
    )
    .all(userId, userId) as Record<string, unknown>[];

  const myServices = db
    .prepare('SELECT * FROM freelance_services WHERE freelancer_id = ? ORDER BY created_at DESC')
    .all(userId) as Record<string, unknown>[];

  const myProjects = db
    .prepare('SELECT * FROM freelance_projects WHERE client_id = ? ORDER BY created_at DESC')
    .all(userId) as Record<string, unknown>[];

  const mySavedJobs = db
    .prepare(
      `
      SELECT j.id, j.title, j.work_mode, j.location, j.salary_min, j.salary_max, c.name AS company_name
      FROM saved_jobs s
      JOIN jobs j ON j.id = s.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
    `
    )
    .all(userId);

  res.json({
    applications: myApplications.map((a) => ({
      id: a.id,
      jobId: a.job_id,
      jobTitle: a.job_title,
      companyName: a.company_name,
      workMode: a.work_mode,
      location: a.location,
      salaryMin: a.salary_min,
      salaryMax: a.salary_max,
      status: a.status,
      coverNote: a.cover_note,
      createdAt: a.created_at,
    })),
    postedJobs: myPostedJobs.map((j) => ({
      id: j.id,
      title: j.title,
      companyName: j.company_name,
      workMode: j.work_mode,
      location: j.location,
      salaryMin: j.salary_min,
      salaryMax: j.salary_max,
      applicantsCount: j.applicants_count,
      status: j.status,
      createdAt: j.created_at,
    })),
    incomingApplicants: incomingApplicants.map((a) => ({
      id: a.id,
      jobId: a.job_id,
      jobTitle: a.job_title,
      candidateName: a.candidate_name,
      candidateTitle: a.candidate_title,
      candidateEmail: a.candidate_email,
      avatarInitials: a.avatar_initials,
      coverNote: a.cover_note,
      portfolioUrl: a.portfolio_url,
      expectedSalary: a.expected_salary,
      status: a.status,
      createdAt: a.created_at,
    })),
    contracts: myContracts.map((c) => ({
      id: c.id,
      title: c.title,
      sourceType: c.source_type,
      clientId: c.client_id,
      freelancerId: c.freelancer_id,
      clientName: c.client_name,
      freelancerName: c.freelancer_name,
      amount: c.amount,
      status: c.status,
      milestones: parseJsonArray(c.milestones_json),
      createdAt: c.created_at,
    })),
    services: myServices.map((s) => ({
      id: s.id,
      title: s.title,
      category: s.category,
      price: s.price,
      deliveryDays: s.delivery_days,
      completedCount: s.completed_count,
    })),
    projects: myProjects.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      budgetMin: p.budget_min,
      budgetMax: p.budget_max,
      status: p.status,
    })),
    savedJobs: mySavedJobs,
  });
});

export default router;
