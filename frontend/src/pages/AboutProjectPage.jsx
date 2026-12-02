import React from 'react';
import {
  ArrowDown,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Layers,
  PawPrint,
  Target,
} from 'lucide-react';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const ARCHITECTURE_STEPS = [
  { title: 'Wildlife Data Sources', detail: 'Field surveys, ranger logs, sanctuary records & synthetic CSV feeds' },
  { title: 'Data Collection and CSV Upload', detail: 'Schema validation, missing-value checks & duplicate filtering' },
  { title: 'Data Preprocessing using Python', detail: 'Pandas & NumPy normalization, date parsing & row-key generation' },
  { title: 'Apache HBase', detail: 'Column-family store (wildlife_observations & wildlife_region_index)' },
  { title: 'Distributed Storage through HDFS', detail: 'Fault-tolerant HFile & WAL persistence across Hadoop DataNodes' },
  { title: 'Data Retrieval and Processing', detail: 'HappyBase Thrift scans, region prefix lookups & column filters' },
  { title: 'Pattern Discovery and Analytics', detail: 'Temporal, spatial, species trends & Z-score anomaly detection' },
  { title: 'FastAPI Backend', detail: 'RESTful JSON/CSV APIs with Demo Mode & verified HBase Mode' },
  { title: 'React Analytics Dashboard', detail: 'Interactive charts, OpenStreetMap views & HBase Explorer' },
  { title: 'Wildlife Conservation Insights', detail: 'Evidence-based findings & printable conservation reports' },
];

export default function AboutProjectPage() {
  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/dhole.webp"
        imageAlt="Close-up portrait of an Indian Wild Dog (Dhole)"
        speciesLabel="Indian Wild Dog (Dhole)"
        scientificName="Cuon alpinus"
        eyebrow="ACADEMIC BIG DATA ARCHITECTURE"
        title="Technology for a Wilder Tomorrow"
        subtitle="Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery — architecture, methodology, and open wildlife credits."
        objectPosition="70% 28%"
        scrollTargetId="about-project-section"
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/dhole.webp" objectPosition="70% 28%">
        <div id="about-project-section" className="scroll-mt-24 space-y-6">
          {/* Editorial Summary Card */}
          <div className="rounded-2xl border border-yellow-300/90 bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#FEF9C3]/55 p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3 lg:max-w-3xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15] px-3 py-1 text-xs font-bold text-[#1F2937]">
                  <PawPrint className="h-3.5 w-3.5" />
                  Big Data Analytics Academic Project
                </span>
                <h2 className="font-serif text-2xl font-bold text-[#1F2937] sm:text-3xl">
                  Wildlife Conservation Data Analytics: An Apache HBase Approach to Pattern Discovery
                </h2>
                <p className="text-sm leading-relaxed text-[#1F2937]">
                  This project demonstrates the use of Apache HBase for storing and analyzing large-scale
                  wildlife conservation datasets. It focuses on discovering temporal, spatial, and
                  species-related patterns to support wildlife monitoring and conservation planning.
                </p>
              </div>
              <div className="shrink-0 space-y-2 rounded-xl border border-yellow-200/90 bg-white/90 p-4 text-xs shadow-sm backdrop-blur-sm">
                <div>
                  <span className="text-[#6B7280]">Project Domain</span>
                  <p className="font-bold text-[#1F2937]">Big Data Analytics</p>
                </div>
                <div className="border-t border-gray-100 pt-2">
                  <span className="text-[#6B7280]">Main Technology</span>
                  <p className="font-bold text-amber-700">Apache HBase</p>
                </div>
              </div>
            </div>
          </div>

      {/* Problem, Objectives, Existing & Proposed System */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md">
          <h3 className="mb-2 flex items-center gap-2 font-serif text-lg font-semibold text-[#1F2937]">
            <FileText className="h-4 w-4 text-amber-500" />
            Problem Statement
          </h3>
          <p className="text-xs leading-relaxed text-[#6B7280]">
            Modern wildlife monitoring generates diverse observation logs spanning species counts,
            coordinates, seasonal sightings, and behavioral metadata. Traditional relational tables
            struggle with sparse attributes, multi-year append volumes, and rapid region-based scans,
            delaying the discovery of migration shifts and population anomalies.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md">
          <h3 className="mb-2 flex items-center gap-2 font-serif text-lg font-semibold text-[#1F2937]">
            <Target className="h-4 w-4 text-amber-500" />
            Objectives
          </h3>
          <ul className="space-y-1.5 text-xs text-[#6B7280]">
            {[
              'Design a scalable Apache HBase column-family schema with composite animal-date row keys and a secondary region index.',
              'Build a dual-mode FastAPI backend supporting both live HBase Thrift connections and offline Demo Mode.',
              'Implement automated temporal, spatial, species, migration, and Z-score anomaly pattern discovery.',
              'Deliver an accessible, responsive white-and-yellow conservation dashboard with CSV ingestion and printable reporting.',
            ].map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h3 className="mb-2 text-base font-bold text-[#1F2937]">Existing System</h3>
          <p className="text-xs leading-relaxed text-[#6B7280]">
            Conventional conservation workflows often rely on isolated spreadsheets, static CSV files,
            or rigid RDBMS schemas. Cross-regional trend aggregation requires manual joins, lacks
            real-time anomaly flagging, and offers limited visual tooling for multi-species
            exploration.
          </p>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h3 className="mb-2 text-base font-bold text-[#1F2937]">Proposed System</h3>
          <p className="text-xs leading-relaxed text-[#6B7280]">
            Our proposed architecture ingests validated observation records into Apache HBase backed
            by HDFS, leveraging composite row keys (<code className="font-mono">animal_id#date#obs_id</code>)
            and a region index table (<code className="font-mono">region#date#obs_id</code>). A Python
            FastAPI + Pandas/NumPy engine computes dynamic analytics and serves an interactive React
            dashboard.
          </p>
        </div>
      </div>

      {/* Technologies Used & Expected Outcomes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Cpu className="h-4 w-4 text-amber-500" />
            Technologies Used
          </h3>
          <div className="space-y-2.5 text-xs">
            {[
              ['Main Big Data Store', 'Apache HBase (Column-Family NoSQL via Thrift + HappyBase)'],
              ['Distributed Storage', 'Apache Hadoop & HDFS'],
              ['Backend & Analytics', 'Python, FastAPI, Pandas, NumPy'],
              ['Frontend & Maps', 'React.js, Vite, Tailwind CSS, Recharts, Leaflet (OpenStreetMap)'],
            ].map(([label, tech]) => (
              <div key={label} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                <p className="font-semibold text-[#1F2937]">{label}</p>
                <p className="mt-0.5 text-[#6B7280]">{tech}</p>
              </div>
            ))}
          </div>

          <h3 className="mb-2 mt-5 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Database className="h-4 w-4 text-amber-500" />
            Expected Outcomes
          </h3>
          <ul className="space-y-1.5 text-xs text-[#6B7280]">
            <li>• Fast region-wise and species-wise querying on column-oriented storage.</li>
            <li>• Clear visibility into seasonal observation peaks and regional activity shifts.</li>
            <li>• Early statistical flagging of unusual sighting counts for field investigation.</li>
          </ul>
        </div>

        {/* System Architecture Diagram */}
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-7">
          <h3 className="mb-1 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Layers className="h-4 w-4 text-amber-500" />
            System Architecture Pipeline
          </h3>
          <p className="mb-4 text-xs text-[#6B7280]">
            End-to-end Big Data pipeline from field CSV ingestion to Apache HBase storage and React insights
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ARCHITECTURE_STEPS.map((step, idx) => (
              <div key={step.title} className="flex flex-col items-center">
                <div className="w-full rounded-xl border border-yellow-300 bg-[#FEF9C3]/45 px-4 py-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1F2937]">
                      {idx + 1}. {step.title}
                    </span>
                    <span className="rounded-md bg-[#FACC15] px-1.5 py-0.5 text-[10px] font-bold text-[#1F2937]">
                      Layer {idx + 1}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#6B7280]">{step.detail}</p>
                </div>
                {idx < ARCHITECTURE_STEPS.length - 1 && (
                  <ArrowDown className="my-0.5 h-3.5 w-3.5 text-amber-500 sm:hidden" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Photography Attribution & Transparency */}
      <div className="rounded-xl border border-gray-200 bg-[#FFFBEB]/50 p-4 text-xs text-[#6B7280]">
        <strong className="text-[#1F2937]">Wildlife Photography Attribution:</strong>{' '}
        Asian Elephant (Bandipur), Indian Gaur (Valparai), Gharial, and Indian Wild Dog (Dhole) hero portraits incorporate open-licensed photography via Wikimedia Commons, graded for editorial contrast; Bengal Tiger, Indian Rhinoceros, Spotted Deer, Indian Leopard, Indian Peafowl, and Sloth Bear portraits are original studio-graded wildlife renders.
      </div>
        </div>
      </PageBackdropTexture>
    </div>
  );
}
