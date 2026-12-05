'use strict';

// All published project claims are kept here so the case studies are easy to update.
const projects = {
  "krishi-sakhi": {
    "name": "Krishi Sakhi",
    "category": "Major project · Multilingual AI",
    "lead": "A farmer can ask a question in Kannada, photograph a crop leaf, or look up mandi prices from the same interface.",
    "sections": [
      [
        "From a question to a grounded answer",
        "Whisper transcribes speech. BGE-M3 embeds the question, FAISS retrieves relevant agricultural records, and Qwen2.5 uses those records to draft a response. IndicTrans2 handles Kannada–English translation."
      ],
      [
        "From an image to a diagnosis suggestion",
        "The crop classifier predicts a disease class from a leaf image. The project evaluation covered 21 classes and reported 95.34% validation accuracy. A Grad-CAM overlay highlights image regions that influenced the prediction."
      ],
      [
        "What sits behind the interface",
        "The React client talks to Node.js and Express for profiles, history, and market information. FastAPI serves model inference, while PostgreSQL stores application data. The retrieval corpus contains 188,152 agricultural records."
      ]
    ],
    "source": "https://github.com/shivashankar26120/Krishisakhi"
  },
  "vayu-drishya": {
    "name": "Vayu-Drishya",
    "category": "Smart India Hackathon 2025 · Computer vision",
    "lead": "Thermal images reveal temperature patterns but can lose fine spatial detail. Our prototype explores whether higher-resolution optical imagery of the same scene can help recover that detail.",
    "sections": [
      [
        "Model design",
        "We prepared 1,025 image triplets for a conditional GAN. A U-Net generator combines the low-resolution thermal image with optical guidance. A PatchGAN discriminator evaluates local image patches during training."
      ],
      [
        "Reading the results",
        "A checkpoint reached 30.61 dB PSNR and 0.9165 SSIM on one training-data batch. Those figures describe an early checkpoint. Performance on unseen scenes still needs evaluation."
      ],
      [
        "Challenge context",
        "The project addressed an ISRO problem statement at Smart India Hackathon 2025. Our team advanced through the college selection stage."
      ]
    ]
  },
  "mindease": {
    "name": "MindEase Pro",
    "category": "InnoRise hackathon · Conversational AI",
    "lead": "An experimental wellness companion that combines reflective conversations with a personal mood history.",
    "sections": [
      [
        "How it works",
        "A React interface captures check-ins. The Express backend combines sentiment cues with emotion-aware prompts for Gemini, with fallback responses if generation is unavailable."
      ],
      [
        "What I worked on",
        "I integrated text sentiment analysis and acoustic voice features with the conversational flow. MongoDB stores the data used for mood trends and authenticated sessions."
      ],
      [
        "Hackathon result",
        "Our team earned second prize at the college-level InnoRise hackathon."
      ]
    ]
  },
  "coco": {
    "name": "dFreshy (COCO)",
    "category": "Full-stack project · Food delivery",
    "lead": "A food-delivery application project built around a coconut retail concept.",
    "sections": [
      [
        "Project focus",
        "COCO explores how a local coconut seller can bring the ordering experience online. It sits alongside my AI projects as an example of my interest in everyday retail software."
      ],
      [
        "Project access",
        "I’m preparing the project for a public walkthrough."
      ]
    ]
  },
  "voting": {
    "name": "Online Voting System",
    "category": "Full-stack project · Web3",
    "lead": "An academic voting prototype that connects a conventional voter account to an Ethereum wallet.",
    "sections": [
      [
        "Voter flow",
        "A voter registers and signs in, receives a voter ID, and binds a MetaMask address to their account. The prototype adds face verification as a separate check in the voting flow."
      ],
      [
        "Implementation",
        "The MERN stack manages application accounts and administration. Solidity contracts run on a local Hardhat network, and MetaMask connects the browser to the voting contract."
      ]
    ]
  },
  "workout": {
    "name": "Workout & Diet Recommender",
    "category": "Machine learning · Recommendation systems",
    "lead": "A Streamlit application that uses profile data to recommend workouts and rank meal options.",
    "sections": [
      [
        "From data to recommendations",
        "The project combines 3,000 user profiles with 1,014 food items. A Random Forest serves as the workout baseline, while a regression model estimates calorie targets and meal ranking helps select food options."
      ],
      [
        "Evaluation",
        "The regression achieved an RMSE of 66.28 kcal against formula-derived maintenance-calorie targets. This measures agreement with the formula used to generate the targets."
      ]
    ]
  }
};
const dialog = document.getElementById('project-dialog');
const content = document.getElementById('case-content');
const closeButton = dialog.querySelector('.close-button');
let returnFocus = null;
let navigatedFromPage = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderProject(project) {
  content.replaceChildren();
  const title = element('h2', project.name);
  title.id = 'case-title';
  content.append(element('p', project.category, 'case-kicker'), title, element('p', project.lead, 'case-lead'));
  for (const [heading, body] of project.sections) {
    const section = element('section', '', 'case-block');
    section.append(element('h3', heading), element('p', body));
    content.append(section);
  }
  const footer = element('div', '', 'case-footer');
  footer.append(element('span', 'Demo · Available soon', 'case-status'));
  if (project.source) {
    const link = element('a', 'View source on GitHub');
    link.href = project.source;
    footer.append(link);
  }
  content.append(footer);
}

function syncProject() {
  const slug = location.hash.startsWith('#project-') ? location.hash.slice(9) : '';
  const project = Object.hasOwn(projects, slug) && projects[slug];
  if (project) {
    renderProject(project);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    closeButton.focus({preventScroll:true});
  } else if (dialog.open) {
    dialog.close();
    returnFocus?.focus({preventScroll:true});
    navigatedFromPage = false;
  }
}

function closeProject() {
  if (navigatedFromPage) history.back();
  else {
    history.replaceState(null, '', '#work');
    syncProject();
    document.getElementById('work').scrollIntoView();
  }
}

for (const link of document.querySelectorAll('[data-project]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    returnFocus = link;
    navigatedFromPage = true;
  });
}
closeButton.addEventListener('click', closeProject);
dialog.addEventListener('cancel', event => { event.preventDefault(); closeProject(); });
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) closeProject();
});
window.addEventListener('hashchange', syncProject);
syncProject();
