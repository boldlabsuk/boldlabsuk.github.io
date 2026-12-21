import { ExternalLink } from '@/client/components/ExternalLink'
import {
  type ApplicationStatus,
  phdDuration,
  phdEntry,
  phdPlaces,
} from '@/shared/opportunities/opportunities'

import { applicationDeadline, uclStudentships } from './PhdSummary'

const engineeringScience =
  'https://www.ox.ac.uk/admissions/graduate/courses/dphil-engineering-science'

// Preserve row and column labels when transcribing the PDF's score chart.
const englishScores = [
  ['IELTS Academic (Institution code: 0713)', '7.5', '7.0'],
  [
    'TOEFL iBT* including the ‘Home Edition’ (Institution code: 0490)',
    '110',
    'Listening 22, Reading 24, Speaking 25, Writing 24',
  ],
  ['C1 Advanced†', '191', '185'],
  ['C2 Proficiency‡', '191', '185'],
  ['Oxford Test of English Advanced', '165', '155'],
]

// Keep each title next to its content so the navigation and article agree.
export const phdSections = [
  {
    id: 'about-bold',
    title: 'About BOLD',
    body: (
      <>
        <p>
          The British Open-ended Learning and Discovery (BOLD) Laboratory
          provides outstanding graduate students with the opportunity to pursue
          a fully funded DPhil / PhD at the University of Oxford, Imperial
          College London and University College London (UCL), contributing to
          pioneering research in Artificial Intelligence (AI).
        </p>
        <p>
          BOLD is a collaborative research lab bringing together internationally
          leading AI researchers from the University of Oxford, Imperial College
          London, and University College London (UCL).
        </p>
        <p>
          BOLD aims to advance fundamental AI research through an ambitious,
          collaborative and interdisciplinary approach, with the goal of
          developing transformative technologies that benefit humanity.
        </p>
        <p>
          The laboratory’s vision is built around two central principles.
          Academic research can deliver paradigm-changing breakthroughs in AI,
          supporting a pluralistic, distributed and open-source AI ecosystem.
          New approaches to academic research, characterised by greater
          collaboration, agility, transparency and shared resources, can
          accelerate scientific discovery.
        </p>
        <p>
          BOLD is seeking talented and motivated doctoral students who share
          this vision and are eager to contribute to its development.
        </p>
        <p>
          BOLD is committed to equality, diversity and inclusion and welcomes
          applications from candidates of all backgrounds, particularly those
          currently underrepresented in engineering and AI research.
        </p>
      </>
    ),
  },
  {
    id: 'research-areas',
    title: 'Research areas',
    body: (
      <>
        <p>
          BOLD’s research programme focuses on three core areas of Artificial
          Intelligence.
        </p>
        <h3>Beyond Backpropagation</h3>
        <p>
          Exploring alternatives to conventional neural network optimisation,
          including zeroth-order, population-based and hybrid methods such as
          EGGROLL. Research aims to overcome the limitations of backpropagation
          and develop more efficient, decentralised and adaptable AI systems.
        </p>
        <h3>Human-Centric Learning and Discovery</h3>
        <p>
          Developing AI tools and algorithms that enhance human collaboration
          and research productivity. This includes the BOLD Operating System and
          approaches to decentralised foundation model training, creating a
          collaborative environment where AI advances accelerate human-centric
          scientific discovery.
        </p>
        <h3>Embodied Learning</h3>
        <p>
          Developing efficient and adaptive AI systems for robotics and
          autonomous vehicles, with a focus on autonomous skill discovery,
          resilient adaptation and resource-efficient learning. Research will
          apply advances in fundamental AI to real-world challenges.
        </p>
        <p>
          All DPhil/PhD positions will be aligned with the overall approach and
          core research areas of BOLD. As such, please ensure that your research
          proposal aligns well with at least one of the three core research
          areas of BOLD.
        </p>
      </>
    ),
  },
  {
    id: 'training-and-development',
    title: 'Training and development',
    body: (
      <>
        <p>
          BOLD provides a comprehensive doctoral training programme combining
          technical expertise, professional development and collaborative
          research opportunities across its three partner universities.
        </p>
        <h3>Initial training</h3>
        <p>
          Students will undertake an induction at their host institution,
          followed by a four-week intensive programme in Oxford. This will
          include technical and transferable skills training, research
          integrity, responsible innovation, the BOLD Collaboration Week, and an
          interdisciplinary group research challenge.
        </p>
        <h3>Ongoing development</h3>
        <p>
          Throughout their studies, students will participate in seminars,
          reading groups, research presentations and collaborative activities,
          benefiting from regular feedback and engagement with academic and
          industry partners.
        </p>
        <p>
          Students will spend regular time (one or two days a week) at BOLD’s
          Headquarters in Oxford and will participate in twice-yearly events
          across the partner institutions. These will provide further training
          in research design, science communication, entrepreneurship and career
          development, alongside opportunities for interdisciplinary
          collaboration and industry-led challenges.
        </p>
      </>
    ),
  },
  {
    id: 'study-locations',
    title: 'Study locations',
    body: (
      <>
        <p>
          The programme is offered on a full-time basis, with an expected
          duration of {phdDuration}. Students will join a single BOLD cohort
          across the three partner universities, beginning in {phdEntry}.
        </p>
        <p>
          Oxford students will be based in the University’s Departments of
          Engineering Science or Computer Science, as appropriate to their
          doctoral programme. UCL students will be based in the Departments of
          Electronic &amp; Electrical Engineering or Computer Science, as
          appropriate to their doctoral programme. Imperial students will be
          based at the Department of Computing.
        </p>
        <h3>Official course title and award</h3>
        <p>The course title and award depend on the final destination.</p>
        <ul>
          <li>
            <ExternalLink href={engineeringScience}>
              Doctor of Philosophy (Department of Engineering Science, Oxford)
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/courses/dphil-computer-science">
              Doctor of Philosophy (Department of Computer Science, Oxford)
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.ucl.ac.uk/study/prospective-students/graduate/courses/electronic-and-electrical-engineering-mphilphd">
              Doctor of Philosophy (Department of Electronic &amp; Electrical
              Engineering, UCL)
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.ucl.ac.uk/study/prospective-students/graduate/courses/computer-science-mphilphd">
              Doctor of Philosophy (Department of Computer Science, UCL)
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.imperial.ac.uk/computing/prospective-students/courses/phd/">
              Doctor of Philosophy (Department of Computing, Imperial College
              London)
            </ExternalLink>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'funding-and-costs',
    title: 'Funding and costs',
    body: renderFunding,
  },
  {
    id: 'supervisors',
    title: 'Supervisors',
    body: (
      <>
        <h3>Main supervisors</h3>
        <ul>
          <li>
            <strong>Oxford</strong> – Jakob Foerster, João Henriques, Ani
            Calinescu
          </li>
          <li>
            <strong>Imperial</strong> – Antoine Cully
          </li>
          <li>
            <strong>UCL</strong> – Laura Toni, Tim Rocktäschel
          </li>
        </ul>
        <h3>Adjunct BOLD faculty involved in co-supervision</h3>
        <ul>
          <li>Roberta Raileanu (UCL/Google DeepMind)</li>
          <li>Ed Grefenstette (UCL/Google DeepMind)</li>
          <li>Jack Parker-Holder (UCL/Google DeepMind)</li>
          <li>Borja Gonzalez Leon (Iconic)</li>
          <li>Shimon Whiteson (Google DeepMind)</li>
        </ul>
      </>
    ),
  },
  {
    id: 'entry-requirements',
    title: 'Entry requirements',
    body: (
      <>
        <p>
          Candidates will be assessed against Oxford entry requirements
          regardless of destination, in the first instance. Please be aware UCL
          and Imperial may have different or additional requirements, and you
          should consult the relevant course page for information about academic
          entry requirements, English language proficiency and supporting
          documentation before applying, as these may be required before
          registration at UCL or Imperial.
        </p>
        <p>
          Some contextual data provided through the application form may be
          considered during the assessment and selection process to better
          understand the context of your achievements.
        </p>
        <p>
          Candidates are encouraged to familiarise themselves with the
          requirements of their intended doctoral programme before submitting an
          application.
        </p>
        <h3>Degree-level qualifications</h3>
        <p>
          As a minimum, applicants should hold or be predicted to achieve a
          first-class or strong upper second-class UK undergraduate degree with
          honours, or its equivalent, in engineering or a related discipline
          relevant for the proposed area of research, such as physics, materials
          science, computer science, applied mathematics or chemistry.
        </p>
        <p>A previous master’s qualification is not required.</p>
        <p>
          For applicants with a degree from the USA, the minimum overall GPA
          that is normally required to meet the undergraduate-level requirement
          is 3.5 out of 4.0.
        </p>
        <p>
          If your degree is not from the UK, we recommend that you visit the
          University’s International Qualifications page for guidance on the
          qualifications and grades that would usually be considered to meet the
          University’s minimum entry requirements.
        </p>
        <h3>GRE General Test scores</h3>
        <p>No Graduate Record Examination (GRE) or GMAT scores are sought.</p>
        <h3>
          Other qualifications, evidence of excellence and relevant experience
        </h3>
        <p>
          Prior publications may be an advantage when applying for graduate
          study in engineering science.
        </p>
        <h3>English language proficiency</h3>
        <p>
          This course requires proficiency in English at the University’s higher
          level. If your first language is not English, you may need to provide
          evidence that you meet this requirement. The minimum scores required
          to meet the University’s higher level are detailed in the table below.
        </p>
        <table>
          <caption>
            Minimum scores required to meet the University’s higher level
            requirement
          </caption>
          <thead>
            <tr>
              <th scope="col">Test</th>
              <th scope="col">Minimum overall score</th>
              <th scope="col">Minimum score per component</th>
            </tr>
          </thead>
          <tbody>
            {englishScores.map(([test, overall, component]) => (
              <tr key={test}>
                <th scope="row">{test}</th>
                <td>{overall}</td>
                <td>{component}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="phd-footnotes">
          <p>
            * Changes to the TOEFL iBT test are being introduced on 21 January
            2026. The University will not accept TOEFL tests taken from that
            date to meet the English language condition until a review of the
            revised test has been completed. Our Application Guide provides full
            details of the tests we accept.
          </p>
          <p>
            † Previously known as the Cambridge Certificate of Advanced English
            or Cambridge English: Advanced (CAE)
          </p>
          <p>
            ‡ Previously known as the Cambridge Certificate of Proficiency in
            English or Cambridge English: Proficiency (CPE)
          </p>
        </div>
        <p>
          Your test must have been taken no more than two years before the start
          date of your course. Our Application Guide provides further
          information about the English language test requirement.
        </p>
        <h3>Declaring extenuating circumstances</h3>
        <p>
          If your ability to meet the entry requirements has been affected by
          the COVID-19 pandemic (eg you were awarded an unclassified/ungraded
          degree) or any other exceptional personal circumstance (e.g. other
          illness or bereavement), please refer to the guidance on extenuating
          circumstances in the Application Guide for information about how to
          declare this so that your application can be considered appropriately.
        </p>
      </>
    ),
  },
  {
    id: 'how-to-apply',
    title: 'How to apply',
    body: renderApplication,
  },
  {
    id: 'further-information',
    title: 'Further information',
    body: (
      <>
        <p>
          For more information about BOLD, its research activities and academic
          community, please visit the{' '}
          <a href="https://bold-lab.ai/">BOLD Laboratory website</a> or email{' '}
          <a href="mailto:postgraduate.admissions@eng.ox.ac.uk">
            postgraduate.admissions@eng.ox.ac.uk
          </a>
          .
        </p>
        <p>
          You can also watch introductory videos about the laboratory and its
          researchers.
        </p>
        <ul>
          <li>
            <ExternalLink href="https://www.youtube.com/watch?v=ldDJsmTSmzA">
              Introduction to BOLD
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.youtube.com/watch?v=uMqi71LD8KU">
              Meet the principal investigators
            </ExternalLink>
          </li>
        </ul>
        <h3>Partner departments</h3>
        <ul>
          <li>
            <ExternalLink href="https://eng.ox.ac.uk/">
              Department of Engineering Science | University of Oxford
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.cs.ox.ac.uk/">
              Department of Computer Science, University of Oxford
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.imperial.ac.uk/computing/">
              Department of Computing | Faculty of Engineering | Imperial
              College London
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.ucl.ac.uk/engineering/computer-science">
              UCL Computer Science | Faculty of Engineering
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.ucl.ac.uk/engineering/electronic-electrical-engineering">
              UCL Electronic &amp; Electrical Engineering | Faculty of
              Engineering
            </ExternalLink>
          </li>
        </ul>
      </>
    ),
  },
]

/** Show the separate UCL studentships only until their own deadline. */
function renderFunding({ uelaApplicationsOpen }: ApplicationStatus) {
  // The main award terms remain available in the archived advert.
  return (
    <>
      <p>
        The {phdEntry} cohort includes {phdPlaces} fully funded EPSRC doctoral
        studentships through BOLD.
      </p>
      <p>
        All successful applicants will receive a fully funded studentship
        covering full tuition fees and a stipend (UKRI minimum stipend + £4,000
        a year) towards living expenses for up to four years.
      </p>
      <p>
        The studentships are funded through UKRI5481: BOLD Fundamental AI
        Research Lab – Studentships.
      </p>
      {uelaApplicationsOpen && uclStudentships}
    </>
  )
}

// Keep the required thesis title and review process visible after closing.
const applicationInstructions = (
  <>
    <p>
      All applications, regardless of the final destination, must be made in the
      first instance to the{' '}
      <strong>DPhil in Engineering Science, Oxford</strong>. When completing the
      application, as part of the thesis title field, please use the following
      text.
    </p>
    <p className="phd-thesis-title">
      BOLD - (name and surname of preferred supervisor) - (preferred host
      institution, if known)
    </p>
    <ul>
      <li>University of Oxford</li>
      <li>Imperial College London</li>
      <li>University College London</li>
    </ul>
    <p>
      Any preferences expressed will be considered where possible, but all
      suitable opportunities across the three institutions may be explored
      regardless of the preference indicated.
    </p>
    <p>
      Applications will be reviewed by a joint admissions committee comprising
      academic staff from all three BOLD partner universities. The committee
      will assess applications for admission, and for successful applicants,
      identify the most appropriate host institution. To enable this review,
      application materials and associated information will be shared among the
      three universities for admissions purposes.
    </p>
  </>
)

const collegePreference = (
  <>
    <h3>College preference</h3>
    <p>
      College preference will only be applicable to applicants who are offered a
      place at the University of Oxford. You will have the option to express a
      preference for one of the following colleges: Reuben College, Wolfson
      College, St Anne’s College, Worcester College.
    </p>
    <p>
      Before deciding, we suggest that you read our brief{' '}
      <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/colleges/introducing-colleges">
        introduction to the college system at Oxford
      </ExternalLink>{' '}
      and our advice about{' '}
      <ExternalLink href="https://www.ox.ac.uk/admissions/graduate/colleges/choosing-college">
        expressing a college preference
      </ExternalLink>
      .
    </p>
  </>
)

/** Keep the Formal Application Path readable after the Oxford deadline. */
function renderApplication({ phdApplicationsOpen }: ApplicationStatus) {
  // The invitation and application link close together.
  return (
    <>
      {phdApplicationsOpen ? (
        <p>
          Applications are invited from outstanding candidates interested in
          undertaking doctoral research in fundamental artificial intelligence
          within the BOLD Laboratory. If you have already applied for a DPhil
          with Jakob Foerster, you do not need to reapply as you will be
          considered for all funding opportunities.
        </p>
      ) : (
        <p>
          <strong>Applications closed on {applicationDeadline}.</strong> The
          instructions below are retained for reference.
        </p>
      )}
      {applicationInstructions}
      <p>
        {phdApplicationsOpen && 'Candidates are encouraged to apply early. '}
        Successful candidates will join the first BOLD doctoral cohort in{' '}
        {phdEntry}.
      </p>
      {collegePreference}
      {phdApplicationsOpen && (
        <>
          <p>
            <strong>
              Applications to BOLD must be submitted by {applicationDeadline}.
            </strong>
          </p>
          <a
            className="button button-primary"
            href={engineeringScience}
            target="_blank"
            rel="noopener noreferrer"
          >
            Apply through Oxford ↗
          </a>
        </>
      )}
    </>
  )
}
