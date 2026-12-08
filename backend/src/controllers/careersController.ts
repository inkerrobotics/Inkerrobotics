import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';

export interface CareerRole {
  id: string;
  title: string;
  meta: string;
  description: string;
  applyUrl: string;
  isActive: boolean;
  order: number;
}

export interface CareerPerk {
  id: string;
  title: string;
  description: string;
}

export interface CareersContent {
  hero: {
    eyebrow: string;
    title: string;
    ctaText: string;
    ctaUrl: string;
  };
  perks: CareerPerk[];
  roles: CareerRole[];
  ojt: {
    eyebrow: string;
    title: string;
    body: string;
    bullets: string[];
  };
}

export const DEFAULT_CAREERS: CareersContent = {
  hero: {
    eyebrow: 'Careers',
    title: 'WORK ON MACHINES THAT SHIP',
    ctaText: 'Apply now',
    ctaUrl: '/contact',
  },
  perks: [
    {
      id: 'perk-1',
      title: 'Robotics & AI projects',
      description: 'Work on humanoids, kiosks, automation and AI engagement systems that ship to real customers.',
    },
    {
      id: 'perk-2',
      title: 'Cross-functional learning',
      description: 'Mechanical, electronics, firmware and software sit in one room — you will touch all of it.',
    },
    {
      id: 'perk-3',
      title: 'Innovation-driven culture',
      description: 'Ideas get prototyped, not filed. If it can be built, someone here will try.',
    },
    {
      id: 'perk-4',
      title: 'Hands-on project exposure',
      description: 'No shadowing from the sidelines. You own a part of the build from day one.',
    },
    {
      id: 'perk-5',
      title: 'Real-world solutions',
      description: 'Everything we make ends up in a bank, a broadcast studio, a campus or a public expo.',
    },
  ],
  roles: [
    {
      id: 'role-robotics-engineer',
      title: 'Robotics Engineer',
      meta: 'Full-time · Kerala, India',
      description: 'Mechanical design, electronics and control systems for humanoid and service robotics.',
      applyUrl: '/contact',
      isActive: true,
      order: 0,
    },
    {
      id: 'role-ai-developer',
      title: 'AI Solutions Developer',
      meta: 'Full-time · Kerala, India',
      description: 'Build the WhatsApp-first engagement and customer management platforms behind our AI vertical.',
      applyUrl: '/contact',
      isActive: true,
      order: 1,
    },
  ],
  ojt: {
    eyebrow: 'Students & graduates',
    title: 'ON-THE-JOB TRAINEE PROGRAM',
    body: 'Structured internships and trainee placements where you work alongside the engineering team on live robotics and AI projects — with mentorship, real hardware and portfolio-ready outcomes at the end of it.',
    bullets: [
      'Live project exposure from week one',
      'Mentored by working engineers',
      'Robotics, electronics, firmware and AI tracks',
    ],
  },
};

const roleSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, 'Role title is required'),
  meta: z.string().trim().min(1, 'Role type / location is required'),
  description: z.string().trim().min(1, 'Role description is required'),
  applyUrl: z.string().trim().min(1).default('/contact'),
  isActive: z.boolean().default(true),
  order: z.coerce.number().int().default(0),
});

const perkSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
});

const careersSchema = z.object({
  hero: z.object({
    eyebrow: z.string().trim().min(1),
    title: z.string().trim().min(1),
    ctaText: z.string().trim().min(1),
    ctaUrl: z.string().trim().min(1),
  }),
  perks: z.array(perkSchema),
  roles: z.array(roleSchema),
  ojt: z.object({
    eyebrow: z.string().trim().min(1),
    title: z.string().trim().min(1),
    body: z.string().trim().min(1),
    bullets: z.array(z.string().trim().min(1)),
  }),
});

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function readCareersFromDb(): Promise<CareersContent> {
  const rows = await prisma.pageSection.findMany({ where: { page: 'careers' } });
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[`${r.section}.${r.field}`] = r.value;
  }

  const hero = safeParseJson(map['hero.data'], DEFAULT_CAREERS.hero);
  const perks = safeParseJson(map['perks.items'], DEFAULT_CAREERS.perks);
  const roles = safeParseJson(map['roles.items'], DEFAULT_CAREERS.roles)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const ojt = safeParseJson(map['ojt.data'], DEFAULT_CAREERS.ojt);

  return { hero, perks, roles, ojt };
}

export async function getCareersPublic(_req: Request, res: Response) {
  try {
    const content = await readCareersFromDb();
    return res.json({
      success: true,
      data: {
        ...content,
        roles: content.roles.filter((r) => r.isActive !== false),
      },
    });
  } catch (err) {
    console.error('[getCareersPublic]', err);
    return res.json({ success: true, data: DEFAULT_CAREERS });
  }
}

export async function getCareersAdmin(_req: Request, res: Response) {
  try {
    const content = await readCareersFromDb();
    return res.json({ success: true, data: content });
  } catch (err) {
    console.error('[getCareersAdmin]', err);
    return res.status(500).json({ success: false, message: 'Failed to load careers content' });
  }
}

export async function updateCareersAdmin(req: Request, res: Response) {
  const parsed = careersSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: 'Please check all required careers fields.',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { hero, perks, roles, ojt } = parsed.data;
  const entries: Array<[string, string, string]> = [
    ['hero', 'data', JSON.stringify(hero)],
    ['perks', 'items', JSON.stringify(perks)],
    ['roles', 'items', JSON.stringify(roles)],
    ['ojt', 'data', JSON.stringify(ojt)],
  ];

  try {
    await Promise.all(
      entries.map(([section, field, value]) =>
        prisma.pageSection.upsert({
          where: { page_section_field: { page: 'careers', section, field } },
          update: { value },
          create: { page: 'careers', section, field, value },
        })
      )
    );
    const updated = await readCareersFromDb();
    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('[updateCareersAdmin]', err);
    return res.status(500).json({ success: false, message: 'Failed to save careers content' });
  }
}
