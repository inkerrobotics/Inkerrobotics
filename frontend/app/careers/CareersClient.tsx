'use client';

import { useEffect, useState } from 'react';
import PageMotion from '@/components/PageMotion';

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

interface CareerRole {
  id: string;
  title: string;
  meta: string;
  description: string;
  applyUrl: string;
  isActive?: boolean;
  order?: number;
}

interface CareerPerk {
  id: string;
  title: string;
  description: string;
}

interface CareersContent {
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

const FALLBACK_CAREERS: CareersContent = {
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
    },
    {
      id: 'role-ai-developer',
      title: 'AI Solutions Developer',
      meta: 'Full-time · Kerala, India',
      description: 'Build the WhatsApp-first engagement and customer management platforms behind our AI vertical.',
      applyUrl: '/contact',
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

export default function CareersClient() {
  const [content, setContent] = useState<CareersContent>(FALLBACK_CAREERS);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/public/careers`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.success && d.data) {
          setContent(d.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="sv-page">
      <PageMotion />
      {/* ── HERO ── */}
      <section className="sv-hero" style={{ minHeight: '72vh' }}>
        <div className="sv-brackets" aria-hidden="true"><i /><i /><i /><i /></div>

        <div className="cg-depth" aria-hidden="true">
          <span className="cg-ghost-type" data-parallax="0.3" data-parallax-x="0.18" data-parallax-trigger="self">CAREERS</span>
          <span className="cg-mark cg-mark-a" data-parallax="0.55" data-parallax-rotate="28" data-parallax-trigger="self" />
          <span className="cg-rule cg-rule-b" data-parallax="0.36" data-parallax-trigger="self" />
        </div>

        <div className="sv-hero-grid">
          <div className="sv-hero-copy">
            <p className="cine-eyebrow" data-anim="fade-up">{content.hero.eyebrow}</p>
            <h1 className="sv-hero-title" data-anim="fade-up">
              {content.hero.title}
            </h1>
            <div className="sv-hero-actions" data-anim="fade-up" data-anim-delay="0.25">
              <a className="cine-btn" href={content.hero.ctaUrl || '/contact'} data-magnetic="0.3">
                <span className="dot" />
                {content.hero.ctaText}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHY INKER ── */}
      <section className="sv-section">
        <div className="cg-depth" aria-hidden="true">
          <span className="cg-mark cg-mark-c" data-parallax="0.5" data-parallax-rotate="-24" data-parallax-trigger="self" />
          <span className="cg-rule cg-rule-a" data-parallax="0.4" data-parallax-trigger="self" />
        </div>

        <div className="sv-inner">
          <div className="sv-limitless-head">
            <h2 className="sv-title" data-anim="words" data-anim-stagger="0.05">WHY BUILD HERE</h2>
            <div className="sv-tags">
              <span className="sv-tag">Robotics</span>
              <span className="sv-tag">AI</span>
              <span className="sv-tag">EduTech</span>
            </div>
          </div>

          <div className="ink-roles">
            {content.perks.map((perk) => (
              <div className="ink-role" key={perk.id} style={{ display: 'block' }}>
                <h4>{perk.title}</h4>
                <p style={{ color: 'rgba(255,255,255,0.62)', marginTop: 10, maxWidth: '70ch' }}>{perk.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── OPEN ROLES ── */}
      <section className="sv-section">
        <div className="cg-depth" aria-hidden="true">
          <span className="cg-ghost-type right" data-parallax="0.26" data-parallax-x="-0.2" data-parallax-trigger="self">ROLES</span>
          <span className="cg-rule cg-rule-c" data-parallax="0.38" data-parallax-trigger="self" />
        </div>

        <div className="sv-inner">
          <p className="cine-eyebrow" data-anim="fade-up">Now hiring</p>
          <h2 className="sv-title" data-anim="words" style={{ marginTop: '0.7rem' }}>OPEN ROLES</h2>
          <div className="sv-divider" />

          <div className="ink-roles">
            {content.roles.length === 0 ? (
              <article className="ink-role">
                <div style={{ flex: '1 1 340px' }}>
                  <h4>No specific openings listed right now</h4>
                  <div className="ink-role-meta">General Applications · Thrissur, Kerala</div>
                  <p style={{ color: 'rgba(255,255,255,0.62)', marginTop: 12, maxWidth: '62ch' }}>
                    We&apos;re always glad to hear from sharp robotics, embedded, AI, and education builders. Send us your work and we&apos;ll reach out when a fit opens up.
                  </p>
                </div>
                <a className="cine-btn" href="/contact" data-magnetic="0.25"><span className="dot" />Get in touch</a>
              </article>
            ) : (
              content.roles.map((role) => (
                <article className="ink-role" key={role.id}>
                  <div style={{ flex: '1 1 340px' }}>
                    <h4>{role.title}</h4>
                    <div className="ink-role-meta">{role.meta}</div>
                    <p style={{ color: 'rgba(255,255,255,0.62)', marginTop: 12, maxWidth: '62ch' }}>{role.description}</p>
                  </div>
                  <a className="cine-btn" href={role.applyUrl || '/contact'} data-magnetic="0.25"><span className="dot" />Apply</a>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* ── OJT / INTERNSHIP ── */}
      <section className="sv-section">
        <div className="sv-inner sv-split">
          <div className="sv-media" data-wipe="left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/Robotics/Robotics.png" alt="On-the-job training at Inker" data-parallax="0.1" />
          </div>

          <div className="sv-copy">
            <p className="cine-eyebrow" data-anim="fade-up">{content.ojt.eyebrow}</p>
            <h2 className="sv-title" data-anim="fade-up">{content.ojt.title}</h2>
            <div className="sv-divider" />
            <p className="cine-body" data-anim="fade-up" data-anim-delay="0.14">
              {content.ojt.body}
            </p>
            <ul className="ink-list">
              {content.ojt.bullets.map((bullet, i) => (
                <li key={i}>{bullet}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── DIVE ── */}
      <section className="sv-dive">
        <div className="sv-brackets" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="sv-dive-media" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/Robotics/Humanoids.png" alt="" />
        </div>
        <h2 className="sv-dive-title" data-anim="chars" data-anim-stagger="0.03">JOIN INKER</h2>
      </section>
    </main>
  );
}
