/**
 * ============================================================================
 * HAMIDREZA SABER — CENTRALIZED SITE DATA & EDITABLE PLACEHOLDER CONFIG
 * ============================================================================
 * Edit ANY text, URL, publication, project, experience, award, or skill right
 * here without touching index.html, style.css, scene3d.js, or main.js.
 *
 * Tips:
 * - Any URL starting with "[" (e.g., "[ADD_DOI_URL]") is automatically styled
 *   as an editable placeholder pill with zero broken links.
 * - To replace your portrait photo:
 *     1. Place your image at: assets/img/profile.jpg
 *     2. Change profile.photo.src below to "assets/img/profile.jpg"
 * - To replace your CV:
 *     Overwrite assets/docs/CV.pdf with your compiled PDF.
 * ============================================================================
 */
window.SITE_DATA = {
  meta: {
    siteTitle: "Hamidreza Saber — Molecular Genetics, Viral Vectors & Computational Genomics",
    description:
      "Academic portfolio of Hamidreza Saber — B.Sc. Candidate in Cellular & Molecular Biology specializing in HIV-1 lentiviral vectors, CAR-T therapy, and reproducible AI-assisted bioinformatics.",
    siteUrl: "https://hamidreza-t82.github.io/",
    copyrightYear: "2026",
    copyrightName: "Hamidreza Saber"
  },

  /* --------------------------------------------------------------------------
     1. HERO & PROFILE HEADER
     -------------------------------------------------------------------------- */
  profile: {
    monogram: "HS",
    // EDIT: Update display name or subtitle anytime
    fullName: "Hamidreza Saber",
    statusBadge: "Molecular Genetics \u2022 Viral Vectors \u2022 Computational Genomics",
    subtitle:
      "B.Sc. Candidate in Cellular & Molecular Biology | Gene Therapy, CAR-T & AI-Assisted Bioinformatics",
    location: "Ardabil, Iran",
    affiliation: "Islamic Azad University, Ardabil Branch",
    email: "hamidreza.saber1382@gmail.com",

    // Concise 3-sentence academic biography
    bio: [
      "I investigate molecular mechanisms of gene delivery and immune engineering, focusing on HIV-1 lentiviral vector architecture, proviral integration biology, and CAR-T cell therapeutics for hematologic malignancies.",
      "In parallel, I build reproducible computational genomics, pathway-aware deep learning, and causal inference pipelines in Python and R to connect multi-tissue transcriptomics with rigorous clinical risk stratification.",
      "My work bridges bench-level molecular genetics with cryptographically auditable statistical workflows designed for transparent scientific translation."
    ],

    // PHOTO SWAP: Drop your portrait at assets/img/profile.jpg and change src below to "assets/img/profile.jpg"
    photo: {
      src: "assets/img/avatar-placeholder.svg",
      fallback: "assets/img/avatar-placeholder.svg",
      alt: "Portrait of Hamidreza Saber"
    },

    // 3 compact highlight badges on the floating 3D-tilt Hero Profile Card
    highlights: [
      { value: "6", label: "Research Tracks" },
      { value: "SHA-256", label: "Open-Source Multi-Omics" },
      { value: "3", label: "Languages" }
    ],

    // Academic & professional profile links
    // Note: LinkedIn, Google Scholar, and ORCID below are pre-filled from your verified profile URLs;
    // update or replace with "[ADD_..._URL]" at any time.
    links: {
      cv: "assets/docs/CV.pdf",
      github: "https://github.com/Hamidreza-T82",
      linkedin: "https://www.linkedin.com/in/hamidreza-saber/",
      scholar: "https://scholar.google.com/citations?user=UIdVt1QAAAAJ&hl=en",
      orcid: "https://orcid.org/0009-0007-7469-8068",
      orcidId: "0009-0007-7469-8068"
    }
  },

  /* --------------------------------------------------------------------------
     2. RESEARCH INTERESTS (6 3D-TILT BENTO CARDS)
     -------------------------------------------------------------------------- */
  researchInterests: [
    {
      id: "lentiviral-vectors",
      index: "01",
      title: "Lentiviral Vector Engineering (HIV-1)",
      description:
        "Design, structural optimization, tropism pseudotyping, and biosafety engineering of next-generation HIV-1-derived lentiviral delivery platforms.",
      accent: "crimson",
      icon: "capsid",
      tags: ["HIV-1 Vectors", "SIN Architecture", "Biosafety"]
    },
    {
      id: "gene-therapy",
      index: "02",
      title: "Gene Therapy & Genetic Modification Systems",
      description:
        "Viral and non-viral delivery paradigms for durable, targeted therapeutic gene modulation and precision genome engineering.",
      accent: "teal",
      icon: "helix",
      tags: ["Gene Delivery", "Viral & Non-Viral", "Genome Modulation"]
    },
    {
      id: "car-t-therapy",
      index: "03",
      title: "CAR-T Cell Therapy & Hematologic Malignancies",
      description:
        "Engineered chimeric antigen receptor T-cell therapeutics targeting leukemia and lymphoma microenvironments, persistence, and safety switches.",
      accent: "cyan",
      icon: "receptor",
      tags: ["CAR-T", "Leukemia / Lymphoma", "Immunotherapy"]
    },
    {
      id: "hiv-pathogenesis",
      index: "04",
      title: "HIV-1 Molecular Pathogenesis, Integration & Latency",
      description:
        "Proviral integration site dynamics, chromatin-mediated transcriptional silencing, viral reservoir persistence, and latency-reversing biology.",
      accent: "gold",
      icon: "integration",
      tags: ["Proviral Integration", "Chromatin Latency", "Persistence"]
    },
    {
      id: "computational-genomics",
      index: "05",
      title: "Computational Genomics & AI-Assisted Bioinformatics",
      description:
        "Biologically constrained deep learning (BINN), multi-tissue transcriptomics, Mendelian randomization, and statistical genetics in Python & R.",
      accent: "teal",
      icon: "network",
      tags: ["PyTorch / R", "Multi-Omics", "Causal Inference"]
    },
    {
      id: "pharmacogenomics",
      index: "06",
      title: "Pharmacogenomics & Translational Oncology",
      description:
        "Precision biomarker stratification and pharmacokinetic insight bridging molecular pharmacology to calibrated clinical outcomes.",
      accent: "crimson",
      icon: "oncology",
      tags: ["Biomarkers", "Precision Medicine", "Clinical Translation"]
    }
  ],

  /* --------------------------------------------------------------------------
     3. FEATURED PROJECTS & OPEN-SOURCE SOFTWARE
     Categories: "multi-omics-ml" | "gene-therapy" | "bioinformatics"
     -------------------------------------------------------------------------- */
  projectFilters: [
    { key: "all", label: "All" },
    { key: "multi-omics-ml", label: "Multi-Omics & ML" },
    { key: "gene-therapy", label: "Gene Therapy" },
    { key: "bioinformatics", label: "Bioinformatics" }
  ],

  projects: [
    {
      id: "t2d-pathwayaware-multiomics",
      featured: true,
      badge: "Flagship Open-Source Study",
      secondaryBadge: "SHA-256 Verified",
      title: "T2D-PathwayAware-MultiOmics",
      description:
        "Five-layer computational study spanning multi-cycle US NHANES (2011\u20132023), a 6-pillar pathway-aware Biologically Informed Neural Network (BINN) with Mondrian split-conformal triage, human pancreatic islet and adipose transcriptomics (GSE164416, GSE159984, GSE70353), two-sample & multivariable Mendelian randomization (MVMR), and multi-continent survival validation (N > 231,000) with end-to-end SHA-256 provenance.",
      repoUrl: "https://github.com/Hamidreza-T82/T2D-PathwayAware-MultiOmics",
      docsUrl: "https://github.com/Hamidreza-T82/T2D-PathwayAware-MultiOmics#readme",
      categories: ["multi-omics-ml", "bioinformatics"],
      tags: [
        "PyTorch",
        "BINN",
        "Transcriptomics",
        "Mendelian Randomization",
        "Survival",
        "SHA-256"
      ],
      metrics: [
        "NHANES 2011\u20132023",
        "3 Human GEO Cohorts",
        "N > 231,000 Survival",
        "6-Pillar Conformal BINN"
      ]
    },
    {
      id: "project-report-1",
      featured: false,
      editablePlaceholder: true,
      badge: "Editable Template",
      title: "[Project Report 1 \u2014 Add Title & Description]",
      description:
        "[Replace this placeholder in assets/js/site-data.js with your lentiviral vector, CAR-T construct design, or wet-lab molecular genetics project report, key findings, and repository/report URL.]",
      repoUrl: "[ADD_PROJECT_1_URL]",
      categories: ["gene-therapy"],
      tags: ["Lentiviral Vector", "Gene Therapy", "[Add Tool / Method]"]
    },
    {
      id: "project-report-2",
      featured: false,
      editablePlaceholder: true,
      badge: "Editable Template",
      title: "[Project Report 2 \u2014 Add Title & Description]",
      description:
        "[Replace this placeholder in assets/js/site-data.js with your bioinformatics, RNA-seq differential expression, pharmacogenomics, or statistical genetics software package and documentation link.]",
      repoUrl: "[ADD_PROJECT_2_URL]",
      categories: ["bioinformatics", "multi-omics-ml"],
      tags: ["Python / R", "Bioinformatics", "[Add Dataset / Method]"]
    }
  ],

  /* --------------------------------------------------------------------------
     4. PUBLICATIONS, PREPRINTS & PRESENTATIONS
     -------------------------------------------------------------------------- */
  publicationFilters: [
    { key: "all", label: "All" },
    { key: "publications", label: "Publications" },
    { key: "presentations", label: "Presentations" }
  ],

  publications: [
    {
      id: "saber-retroviral-lentiviral-vectors",
      type: "publication",
      category: "gene-therapy",
      year: "2026",
      // EDIT: Change status to "Published", "Under Review", or "In Preparation"
      status: "[In Preparation / Review / Published]",
      statusTone: "teal",
      title:
        "Retroviral and Lentiviral Vectors in Gene Therapy: Structural Biology, Clinical Translation, and Next-Generation Frontiers",
      // Use "**Hamidreza Saber**" marker for automatic self-author emphasis
      authors: ["**Hamidreza Saber**", "et al."],
      venue: "[Add Journal / Target Venue]",
      doiLabel: "[ADD DOI]",
      doiUrl: "[ADD_DOI_URL]",
      paperUrl: "[ADD_PAPER_URL]",
      codeUrl: "",
      citationPlain:
        "Saber, H., et al. (2026). Retroviral and Lentiviral Vectors in Gene Therapy: Structural Biology, Clinical Translation, and Next-Generation Frontiers. [Journal / Preprint]. DOI: [ADD DOI].",
      bibtex: `@article{saber2026lentiviral,
  author  = {Saber, Hamidreza and others},
  title   = {Retroviral and Lentiviral Vectors in Gene Therapy: Structural Biology, Clinical Translation, and Next-Generation Frontiers},
  journal = {[Add Journal / Target Venue]},
  year    = {2026},
  doi     = {[ADD DOI]},
  note    = {[In Preparation / Review / Published]}
}`
    },
    {
      id: "saber-adenoviral-vectors-review",
      type: "publication",
      category: "gene-therapy",
      year: "2026",
      status: "[In Preparation / Review / Published]",
      statusTone: "crimson",
      title: "Adenoviral Vectors in Gene Therapy: A Detailed Review",
      authors: ["**Hamidreza Saber**", "et al."],
      venue: "[Add Journal / Target Venue]",
      doiLabel: "[ADD DOI]",
      doiUrl: "[ADD_DOI_URL]",
      paperUrl: "[ADD_PAPER_URL]",
      codeUrl: "",
      citationPlain:
        "Saber, H., et al. (2026). Adenoviral Vectors in Gene Therapy: A Detailed Review. [Journal / Preprint]. DOI: [ADD DOI].",
      bibtex: `@article{saber2026adenoviral,
  author  = {Saber, Hamidreza and others},
  title   = {Adenoviral Vectors in Gene Therapy: A Detailed Review},
  journal = {[Add Journal / Target Venue]},
  year    = {2026},
  doi     = {[ADD DOI]},
  note    = {[In Preparation / Review / Published]}
}`
    },
    {
      id: "saber-skin-regeneration-repair",
      type: "publication",
      category: "regenerative-biology",
      year: "2025",
      status: "[In Preparation / Review / Published]",
      statusTone: "gold",
      title: "New Insights into Skin Regeneration and Repair",
      authors: ["**Hamidreza Saber**", "et al."],
      venue: "[Add Journal / Target Venue]",
      doiLabel: "[ADD DOI]",
      doiUrl: "[ADD_DOI_URL]",
      paperUrl: "[ADD_PAPER_URL]",
      codeUrl: "",
      citationPlain:
        "Saber, H., et al. (2025). New Insights into Skin Regeneration and Repair. [Journal / Preprint]. DOI: [ADD DOI].",
      bibtex: `@article{saber2025skinregeneration,
  author  = {Saber, Hamidreza and others},
  title   = {New Insights into Skin Regeneration and Repair},
  journal = {[Add Journal / Target Venue]},
  year    = {2025},
  doi     = {[ADD DOI]},
  note    = {[In Preparation / Review / Published]}
}`
    }
  ],

  // Posters & Presentations (clean editable slots)
  presentations: [
    {
      id: "presentation-1",
      type: "presentation",
      category: "presentations",
      year: "[YYYY]",
      status: "Conference Presentation",
      editablePlaceholder: true,
      title: "[Conference Presentation #1 \u2014 Add Conference & Title]",
      authors: ["**Hamidreza Saber**"],
      venue: "[Conference / Symposium Name \u2022 City / Virtual]",
      slidesUrl: "[ADD_SLIDES_OR_POSTER_URL]",
      citationPlain:
        "Saber, H. ([YYYY]). [Conference Presentation #1 \u2014 Add Conference & Title]. Presented at [Conference Name].",
      bibtex: `@inproceedings{saber_presentation1,
  author    = {Saber, Hamidreza},
  title     = {[Conference Presentation #1 -- Add Title]},
  booktitle = {[Add Conference Name]},
  year      = {[YYYY]}
}`
    },
    {
      id: "presentation-2",
      type: "presentation",
      category: "presentations",
      year: "[YYYY]",
      status: "Course / Research Talk",
      editablePlaceholder: true,
      title: "[Course / Research Presentation #2 \u2014 Add Venue & Title]",
      authors: ["**Hamidreza Saber**"],
      venue: "[Department Seminar / Course Venue \u2022 Ardabil, Iran]",
      slidesUrl: "[ADD_SLIDES_OR_POSTER_URL]",
      citationPlain:
        "Saber, H. ([YYYY]). [Course / Research Presentation #2 \u2014 Add Venue & Title]. [Venue].",
      bibtex: `@misc{saber_presentation2,
  author       = {Saber, Hamidreza},
  title        = {[Course / Research Presentation #2 -- Add Title]},
  howpublished = {[Add Venue]},
  year         = {[YYYY]}
}`
    }
  ],

  /* --------------------------------------------------------------------------
     5. EDUCATION, WORK EXPERIENCE, HONORS & CERTIFICATES
     -------------------------------------------------------------------------- */
  education: [
    {
      period: "2022 \u2013 2027 (Expected)",
      degree: "B.Sc. in Cellular and Molecular Biology",
      institution: "Islamic Azad University, Ardabil Branch",
      location: "Ardabil, Iran",
      metric: "GPA: 3.55 / 4.00",
      details:
        "Focused coursework and independent research spanning molecular genetics, virology, immunology, cell signaling, pharmacology, and computational bioinformatics."
    }
    /*
     * FUTURE DEGREE TEMPLATE (Uncomment once enrolled — do not publish unstarted degrees):
     * {
     *   period: "2027 \u2013 2029",
     *   degree: "M.Sc. in [Molecular Genetics / Bioinformatics / Gene Therapy]",
     *   institution: "[University Name]",
     *   location: "[City, Country]",
     *   metric: "[Thesis Track / Fellowship]",
     *   details: "[Brief description of graduate thesis focus and advisor.]"
     * }
     */
  ],

  experience: [
    {
      period: "2023 \u2013 Present",
      role: "English Language Instructor",
      organization: "Iranian English Institute",
      location: "Ardabil, Iran",
      highlights:
        "Instruction in academic English, scientific terminology, critical reading of peer-reviewed research articles, technical writing mechanics, and structured oral presentation fluency."
    },
    {
      period: "2023 \u2013 2025 \u00b7 12 Months",
      role: "Pharmacy Technician",
      organization: "Community Pharmacy",
      location: "Ardabil, Iran",
      highlights:
        "Prescription dispensing, pharmaceutical inventory auditing, cold-chain and medication storage compliance, and applied clinical pharmacokinetics and patient counseling protocols."
    }
    /*
     * FUTURE ROLE TEMPLATE (Uncomment to add a research assistantship, internship, or fellowship):
     * {
     *   period: "[YYYY \u2013 YYYY]",
     *   role: "[Research Assistant / Bioinformatics Fellow]",
     *   organization: "[Laboratory / Institution Name]",
     *   location: "[City, Country]",
     *   highlights: "[Summarize key wet-lab or computational contributions and reproducible deliverables.]"
     * }
     */
  ],

  honorsAndCertificates: [
    {
      type: "Honor / Award",
      year: "[YYYY]",
      title: "[Honor / Award #1 \u2014 Year, Title & Link]",
      issuer: "[Awarding University / Society]",
      url: "[ADD_HONOR_VERIFICATION_URL]",
      editablePlaceholder: true
    },
    {
      type: "Certificate",
      year: "[YYYY]",
      title: "[Course / Certificate #1 \u2014 Course Name & Institution]",
      issuer: "[Issuing Institution / Platform]",
      url: "[ADD_CERTIFICATE_1_URL]",
      editablePlaceholder: true
    },
    {
      type: "Certificate",
      year: "[YYYY]",
      title: "[Course / Certificate #2 \u2014 Course Name & Institution]",
      issuer: "[Issuing Institution / Platform]",
      url: "[ADD_CERTIFICATE_2_URL]",
      editablePlaceholder: true
    }
  ],

  /* --------------------------------------------------------------------------
     6. SKILLS & LANGUAGES MATRIX
     -------------------------------------------------------------------------- */
  skills: {
    technical: [
      { label: "Python", group: "core" },
      { label: "R", group: "core" },
      { label: "PyTorch", group: "core" },
      { label: "NumPy / Pandas / SciPy", group: "core" },
      { label: "Biostatistics & Survival Modeling", group: "stats" },
      { label: "Mendelian Randomization", group: "stats" },
      { label: "Git & Reproducible Pipelines", group: "tooling" },
      { label: "[+ Add Lab/Bioinformatics Software]", group: "placeholder", editablePlaceholder: true }
    ],

    languages: [
      {
        name: "Persian",
        level: "Native",
        percent: 100
      },
      {
        name: "Azerbaijani / Turkish",
        level: "Native / Bilingual",
        percent: 100
      },
      {
        name: "English",
        level: "Full Professional Proficiency (Instructor & Scientific Translator)",
        percent: 94
      }
    ],

    softSkills: [
      {
        title: "Scientific Presentation & Visual Storytelling",
        detail: "Translating complex molecular and statistical architectures into clear figures and talks."
      },
      {
        title: "Technical Writing & Documentation",
        detail: "Structured manuscripts, reproducible protocols, and publication-grade code documentation."
      },
      {
        title: "Interdisciplinary Teamwork",
        detail: "Collaborating seamlessly across molecular biology, pharmacology, and data science domains."
      }
    ]
  },

  /* --------------------------------------------------------------------------
     7. ACADEMIC REFERENCES & CONTACT
     Note: Strictly omit private personal phone numbers from public web output.
     -------------------------------------------------------------------------- */
  references: {
    statement:
      "Academic references (Islamic Azad University, Ardabil Branch) available upon request.",
    privacyNote:
      "Faculty contact details are included in the private PDF CV and shared directly for academic inquiries."
  },

  contact: {
    heading: "Correspondence & Research Inquiries",
    summary:
      "I welcome discussions on graduate research opportunities, lentiviral vector & CAR-T collaborations, and reproducible computational genomics software."
  },

  /* --------------------------------------------------------------------------
     8. CINEMATIC 4-ACT 3D SCROLLYTELLING CHAPTERS & METRICS
     (Edit chapter labels, exploded-view callouts, or showcase stats anytime)
     -------------------------------------------------------------------------- */
  cinematic: {
    scrollPrompt: "Scroll to Explore the 3D Lab",

    chapters: [
      { id: "about", code: "01", label: "Helix" },
      { id: "research", code: "02", label: "Vector Lab" },
      { id: "projects", code: "03", label: "Multi-Omics" },
      { id: "publications", code: "04", label: "Publications" },
      { id: "experience", code: "05", label: "Journey" },
      { id: "contact", code: "06", label: "Contact" }
    ],

    // Act 2 Exploded-View Molecular Lab Beats (mapped to researchInterests indices)
    act2Beats: [
      {
        step: "BEAT 01 / 03",
        eyebrow: "Assembled Lentiviral Vector Architecture",
        title: "Precision Gene Delivery & Vector Engineering",
        summary:
          "Engineering self-inactivating HIV-1 lentiviral vectors and hybrid genetic modification systems optimized for durable therapeutic payload delivery and clinical biosafety.",
        interestIds: ["lentiviral-vectors", "gene-therapy"],
        callouts: [
          { code: "ENV", label: "gp120 / gp41 Tropism Spikes" },
          { code: "SIN", label: "3\u2032-LTR Safety Architecture" }
        ]
      },
      {
        step: "BEAT 02 / 03",
        eyebrow: "3D Exploded View \u2022 Capsid & CAR-T Synapse",
        title: "CAR-T Immunotherapy & HIV-1 Latency Biology",
        summary:
          "Radially dissecting the viral envelope, p24 geodesic capsid, and dual ssRNA core alongside chimeric antigen receptor T-cell targeting for hematologic malignancies.",
        interestIds: ["car-t-therapy", "hiv-pathogenesis"],
        callouts: [
          { code: "SHELL", label: "Lipid Bilayer Envelope" },
          { code: "p24", label: "Geodesic Capsid Facets" },
          { code: "ssRNA", label: "Dual Viral Genome + Integrase" },
          { code: "CAR-T", label: "Chimeric Receptor Synapse" }
        ]
      },
      {
        step: "BEAT 03 / 03",
        eyebrow: "Computational Genomics & Translational Bridge",
        title: "AI-Assisted Bioinformatics & Pharmacogenomics",
        summary:
          "Dissolving structural biology into pathway-constrained neural networks, multi-tissue transcriptomics, Mendelian randomization, and precision oncology biomarkers in Python & R.",
        interestIds: ["computational-genomics", "pharmacogenomics"],
        callouts: [
          { code: "OMICS", label: "Python / R Reproducible Pipelines" },
          { code: "PGx", label: "Translational Clinical Stratification" }
        ]
      }
    ],

    // Act 3 Flagship Multi-Omics Showcase Animated Rolling Counters
    flagshipCounters: [
      { target: 231920, suffix: "+", label: "Prospective Subjects", format: "comma" },
      { target: 5, suffix: "", label: "Analytical Layers", format: "int" },
      { target: 6, suffix: "", label: "Biological Pillars", format: "int" },
      { text: "SHA-256", label: "Cryptographic Provenance", format: "static" }
    ]
  }
};
