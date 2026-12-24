// Indicative cut-off Z-scores. These are sample values for demonstration only.
// Replace them with the official cut-off marks published by the UGC each year.
//
// Each course:
//   name     – degree programme
//   uni      – university
//   streams  – A/L streams eligible to apply
//   cutoff   – indicative minimum Z-score

window.STREAMS = [
  "Biological Science",
  "Physical Science",
  "Commerce",
  "Arts",
  "Engineering Technology",
  "Biosystems Technology",
];

window.COURSES = [
  // Biological Science
  { name: "Medicine", uni: "University of Colombo", streams: ["Biological Science"], cutoff: 2.05 },
  { name: "Medicine", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.97 },
  { name: "Medicine", uni: "University of Sri Jayewardenepura", streams: ["Biological Science"], cutoff: 1.96 },
  { name: "Medicine", uni: "University of Kelaniya", streams: ["Biological Science"], cutoff: 1.93 },
  { name: "Medicine", uni: "University of Ruhuna", streams: ["Biological Science"], cutoff: 1.88 },
  { name: "Medicine", uni: "Rajarata University of Sri Lanka", streams: ["Biological Science"], cutoff: 1.81 },
  { name: "Medicine", uni: "University of Jaffna", streams: ["Biological Science"], cutoff: 1.76 },
  { name: "Dental Surgery", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.85 },
  { name: "Veterinary Science", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.66 },
  { name: "Pharmacy", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.61 },
  { name: "Pharmacy", uni: "University of Sri Jayewardenepura", streams: ["Biological Science"], cutoff: 1.58 },
  { name: "Physiotherapy", uni: "University of Colombo", streams: ["Biological Science"], cutoff: 1.55 },
  { name: "Medical Laboratory Science", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.50 },
  { name: "Nursing", uni: "University of Sri Jayewardenepura", streams: ["Biological Science"], cutoff: 1.36 },
  { name: "Food Science & Technology", uni: "University of Sri Jayewardenepura", streams: ["Biological Science"], cutoff: 1.24 },
  { name: "Biological Science", uni: "University of Colombo", streams: ["Biological Science"], cutoff: 1.20 },
  { name: "Agriculture", uni: "University of Peradeniya", streams: ["Biological Science"], cutoff: 1.15 },
  { name: "Biological Science", uni: "University of Kelaniya", streams: ["Biological Science"], cutoff: 1.10 },
  { name: "Agriculture", uni: "University of Ruhuna", streams: ["Biological Science"], cutoff: 1.00 },
  { name: "Agriculture", uni: "Wayamba University of Sri Lanka", streams: ["Biological Science"], cutoff: 0.92 },

  // Physical Science
  { name: "Engineering", uni: "University of Moratuwa", streams: ["Physical Science"], cutoff: 1.86 },
  { name: "Computer Science", uni: "University of Colombo School of Computing", streams: ["Physical Science"], cutoff: 1.76 },
  { name: "Engineering", uni: "University of Peradeniya", streams: ["Physical Science"], cutoff: 1.75 },
  { name: "Information Technology", uni: "University of Moratuwa", streams: ["Physical Science"], cutoff: 1.62 },
  { name: "Architecture", uni: "University of Moratuwa", streams: ["Physical Science"], cutoff: 1.58 },
  { name: "Engineering", uni: "University of Ruhuna", streams: ["Physical Science"], cutoff: 1.56 },
  { name: "Quantity Surveying", uni: "University of Moratuwa", streams: ["Physical Science"], cutoff: 1.45 },
  { name: "Engineering", uni: "University of Jaffna", streams: ["Physical Science"], cutoff: 1.40 },
  { name: "Physical Science", uni: "University of Colombo", streams: ["Physical Science"], cutoff: 1.26 },
  { name: "Physical Science", uni: "University of Sri Jayewardenepura", streams: ["Physical Science"], cutoff: 1.16 },
  { name: "Physical Science", uni: "University of Kelaniya", streams: ["Physical Science"], cutoff: 1.10 },
  { name: "Surveying Science", uni: "Sabaragamuwa University of Sri Lanka", streams: ["Physical Science"], cutoff: 0.90 },

  // Commerce
  { name: "Commerce", uni: "University of Colombo", streams: ["Commerce"], cutoff: 1.55 },
  { name: "Management", uni: "University of Colombo", streams: ["Commerce"], cutoff: 1.50 },
  { name: "Management (Public)", uni: "University of Sri Jayewardenepura", streams: ["Commerce"], cutoff: 1.40 },
  { name: "Commerce", uni: "University of Kelaniya", streams: ["Commerce"], cutoff: 1.25 },
  { name: "Management", uni: "University of Ruhuna", streams: ["Commerce"], cutoff: 1.10 },
  { name: "Management", uni: "South Eastern University of Sri Lanka", streams: ["Commerce"], cutoff: 0.85 },

  // Arts
  { name: "Mass Media", uni: "University of Colombo", streams: ["Arts"], cutoff: 1.65 },
  { name: "Arts", uni: "University of Colombo", streams: ["Arts"], cutoff: 1.45 },
  { name: "Arts", uni: "University of Peradeniya", streams: ["Arts"], cutoff: 1.35 },
  { name: "Arts", uni: "University of Sri Jayewardenepura", streams: ["Arts"], cutoff: 1.25 },
  { name: "Arts", uni: "University of Kelaniya", streams: ["Arts"], cutoff: 1.20 },
  { name: "Visual Arts", uni: "University of the Visual & Performing Arts", streams: ["Arts"], cutoff: 0.95 },
  { name: "Arts", uni: "University of Jaffna", streams: ["Arts"], cutoff: 0.80 },

  // Any stream
  { name: "Law", uni: "University of Colombo", streams: ["Biological Science", "Physical Science", "Commerce", "Arts", "Engineering Technology", "Biosystems Technology"], cutoff: 1.95 },
  { name: "Law", uni: "University of Jaffna", streams: ["Biological Science", "Physical Science", "Commerce", "Arts", "Engineering Technology", "Biosystems Technology"], cutoff: 1.55 },

  // Technology streams
  { name: "Engineering Technology", uni: "University of Colombo", streams: ["Engineering Technology"], cutoff: 1.20 },
  { name: "Information & Communication Technology", uni: "University of Kelaniya", streams: ["Engineering Technology"], cutoff: 1.15 },
  { name: "Engineering Technology", uni: "University of Sri Jayewardenepura", streams: ["Engineering Technology"], cutoff: 1.10 },
  { name: "Engineering Technology", uni: "University of Ruhuna", streams: ["Engineering Technology"], cutoff: 0.95 },
  { name: "Biosystems Technology", uni: "University of Colombo", streams: ["Biosystems Technology"], cutoff: 1.10 },
  { name: "Biosystems Technology", uni: "University of Sri Jayewardenepura", streams: ["Biosystems Technology"], cutoff: 1.05 },
  { name: "Biosystems Technology", uni: "Uva Wellassa University", streams: ["Biosystems Technology"], cutoff: 0.82 },
];
