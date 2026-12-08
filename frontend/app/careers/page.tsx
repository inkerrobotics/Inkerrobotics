import JsonLd from '@/components/JsonLd';
import CareersClient from './CareersClient';

export const metadata = {
  title: "Careers at Inker Robotics — Build the Future",
  description: "Open roles, On-the-Job Trainee (OJT) program, and internship opportunities at Inker Robotics. Work on robotics, AI, EduTech, and experiential technology ecosystems.",
  alternates: { canonical: "/careers" },
  openGraph: {
    title: "Careers at Inker Robotics — Build the Future",
    description: "Open roles, On-the-Job Trainee (OJT) program, and internship opportunities at Inker Robotics. Work on robotics, AI, EduTech, and experiential technology ecosystems.",
    url: "/careers",
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: "Careers at Inker Robotics — Build the Future",
    description: "Open roles, On-the-Job Trainee (OJT) program, and internship opportunities at Inker Robotics. Work on robotics, AI, EduTech, and experiential technology ecosystems."
  }
};

const jsonLd: object[] = [{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://inkerrobotics.com/"},{"@type":"ListItem","position":2,"name":"Careers at Inker Robotics — Build the Future","item":"https://inkerrobotics.com/careers"}]}];

export default function Page() {
  return (
    <>
      {jsonLd.map((d, i) => <JsonLd key={i} data={d} />)}
      <CareersClient />
    </>
  );
}
